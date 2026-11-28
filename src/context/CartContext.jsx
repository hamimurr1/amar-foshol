import { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user, isAuthenticated } = useAuth();

  // Storage key based on user ID or guest
  const storageKey = useMemo(() => {
    return isAuthenticated && user?.id
      ? `user_${user.id}`
      : "guest";
  }, [isAuthenticated, user?.id]);

  // Master dictionary storing carts per account to avoid synchronous setState inside effects
  const [cartStore, setCartStore] = useState(() => {
    try {
      const saved = localStorage.getItem("amar_foshol_carts");
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      console.error("Failed to parse cart store from localStorage:", e);
      return {};
    }
  });

  // Current active cart for the authenticated user or guest.
  // If user is authenticated and has pre-login guest items, seamlessly merge them.
  const cart = useMemo(() => {
    const activeCart = cartStore[storageKey] || [];
    if (isAuthenticated && user?.id && cartStore["guest"]?.length > 0) {
      const merged = [...activeCart];
      for (const guestItem of cartStore["guest"]) {
        const existingIdx = merged.findIndex(
          (item) => String(item.id) === String(guestItem.id) || String(item.productId) === String(guestItem.id)
        );
        if (existingIdx > -1) {
          const maxStock = guestItem.stock || 9999;
          merged[existingIdx] = {
            ...merged[existingIdx],
            quantity: Math.min(merged[existingIdx].quantity + guestItem.quantity, maxStock),
          };
        } else {
          merged.push({ ...guestItem });
        }
      }
      return merged;
    }
    return activeCart;
  }, [cartStore, storageKey, isAuthenticated, user?.id]);

  // Toast / notification state for UI feedback
  const [cartToast, setCartToast] = useState(null);

  // Persist master cart dictionary whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem("amar_foshol_carts", JSON.stringify(cartStore));
    } catch (e) {
      console.error("Failed to persist cart store:", e);
    }
  }, [cartStore]);

  /**
   * Add a product to the cart
   */
  const addToCart = useCallback((product, qty = 1) => {
    const quantity = Math.max(1, Number(qty) || 1);
    const stockAvailable =
      typeof product.stockQuantity === "number"
        ? product.stockQuantity
        : typeof product.stock === "number"
        ? product.stock
        : parseFloat(product.stock) || 9999;

    if (stockAvailable <= 0) {
      return { success: false, message: "Out of stock" };
    }

    let addedSuccessfully = true;
    let actualAddedQty = quantity;

    setCartStore((prevStore) => {
      const currentCart = prevStore[storageKey] || [];
      const existingIndex = currentCart.findIndex(
        (item) => String(item.id) === String(product.id) || String(item.productId) === String(product.id)
      );

      let updatedCart;
      if (existingIndex > -1) {
        const existing = currentCart[existingIndex];
        const newQty = existing.quantity + quantity;

        if (newQty > stockAvailable) {
          actualAddedQty = Math.max(0, stockAvailable - existing.quantity);
          if (actualAddedQty <= 0) {
            addedSuccessfully = false;
            return prevStore;
          }
          updatedCart = [...currentCart];
          updatedCart[existingIndex] = {
            ...existing,
            quantity: stockAvailable,
            stock: stockAvailable,
          };
        } else {
          updatedCart = [...currentCart];
          updatedCart[existingIndex] = {
            ...existing,
            quantity: newQty,
            stock: stockAvailable,
          };
        }
      } else {
        const cappedQty = Math.min(quantity, stockAvailable);
        updatedCart = [
          ...currentCart,
          {
            id: product.id,
            productId: product.id,
            name: product.name,
            price: Number(product.price) || 0,
            marketPrice: Number(product.marketPrice || product.market_price) || Number(product.price),
            unit: product.unit || "kg",
            image:
              product.image ||
              product.imageUrl ||
              product.image_url ||
              "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80",
            farmer: product.farmer || product.farmerName || "Local Farmer",
            farmerId: product.farmerId || product.farmer_id || null,
            location: product.location || product.district || "Bangladesh",
            stock: stockAvailable,
            quantity: cappedQty,
          },
        ];
      }

      return {
        ...prevStore,
        [storageKey]: updatedCart,
      };
    });

    if (addedSuccessfully) {
      setCartToast({
        id: Date.now(),
        name: product.name,
        quantity: actualAddedQty,
        unit: product.unit || "kg",
      });
      setTimeout(() => setCartToast(null), 3500);
    }

    return { success: addedSuccessfully, quantity: actualAddedQty };
  }, [storageKey]);

  /**
   * Update quantity of an item
   */
  const updateQuantity = useCallback((productId, newQuantity) => {
    const qty = Number(newQuantity);
    setCartStore((prevStore) => {
      const currentCart = prevStore[storageKey] || [];
      const updatedCart = currentCart.map((item) => {
        if (String(item.id) === String(productId) || String(item.productId) === String(productId)) {
          const maxStock = item.stock || 9999;
          const safeQty = Math.max(1, Math.min(qty, maxStock));
          return { ...item, quantity: safeQty };
        }
        return item;
      });

      return {
        ...prevStore,
        [storageKey]: updatedCart,
      };
    });
  }, [storageKey]);

  /**
   * Remove a product from the cart
   */
  const removeFromCart = useCallback((productId) => {
    setCartStore((prevStore) => {
      const currentCart = prevStore[storageKey] || [];
      const updatedCart = currentCart.filter(
        (item) => String(item.id) !== String(productId) && String(item.productId) !== String(productId)
      );

      return {
        ...prevStore,
        [storageKey]: updatedCart,
      };
    });
  }, [storageKey]);

  /**
   * Clear active cart
   */
  const clearCart = useCallback(() => {
    setCartStore((prevStore) => ({
      ...prevStore,
      [storageKey]: [],
      guest: [],
    }));
  }, [storageKey]);

  // Derived calculations
  const totalItemCount = useMemo(() => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  }, [cart]);

  const uniqueItemCount = cart.length;

  const subtotal = useMemo(() => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  }, [cart]);

  const totalMarketPrice = useMemo(() => {
    return cart.reduce(
      (total, item) => total + (item.marketPrice || item.price) * item.quantity,
      0
    );
  }, [cart]);

  const totalSavings = Math.max(0, totalMarketPrice - subtotal);

  const value = useMemo(
    () => ({
      cart,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      totalItemCount,
      uniqueItemCount,
      subtotal,
      totalSavings,
      cartToast,
      setCartToast,
    }),
    [
      cart,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      totalItemCount,
      uniqueItemCount,
      subtotal,
      totalSavings,
      cartToast,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
