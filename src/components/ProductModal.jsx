import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { getImageUrl } from "../services/api";

// ProductModal shows detailed product information, available stock, and cart/checkout actions
export default function ProductModal({ product, onClose }) {
  const { t, formatNumber, formatPrice } = useLanguage();
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  // State for order quantity in kg / units
  const [quantity, setQuantity] = useState(1);
  const [addedSuccess, setAddedSuccess] = useState(false);

  // If no product is selected, do not render anything
  if (!product) return null;

  const maxStock =
    typeof product.stockQuantity === "number"
      ? product.stockQuantity
      : typeof product.stock === "number"
      ? product.stock
      : parseFloat(product.stock) || 9999;

  const isOutOfStock = maxStock <= 0;

  // Calculate total price based on selected quantity
  const totalPrice = product.price * quantity;

  // Translate category name if available
  const categoryLabel = t(`categories.${product.category}`, product.category);

  // Handle Add to Cart
  const handleAddToCart = () => {
    const res = addToCart(product, quantity);
    if (res.success) {
      setAddedSuccess(true);
    }
  };

  // Handle Direct Buy Now
  const handleBuyNow = () => {
    addToCart(product, quantity);
    onClose();
    if (!isAuthenticated) {
      navigate("/login?redirect=/checkout");
    } else {
      navigate("/checkout");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-fade-in">
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        {/* Close Button */}
        <button
          type="button"
          aria-label={t("productModal.closeAria") || "Close"}
          onClick={onClose}
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
        >
          ✕
        </button>

        {/* Modal Header with Category Badge */}
        <div className="mb-4">
          <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">
            {categoryLabel}
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
            {product.name}
          </h2>
        </div>

        {/* Product Image */}
        <div className="relative mb-5 h-56 overflow-hidden rounded-2xl bg-green-50 border border-gray-100">
          <img
            src={getImageUrl(product.image, "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80")}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Farmer & Location Info */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-green-100 bg-green-50/60 p-4 text-sm">
          <div>
            <p className="font-semibold text-slate-800">
              👨‍🌾 {t("productModal.farmer")}: <span className="text-green-800 font-bold">{product.farmer}</span>
            </p>
            <p className="mt-1 text-xs text-slate-600">
              📍 {t("productModal.location")}: {product.location}
            </p>
          </div>
          <div className="text-right">
            <span className="font-bold text-amber-500">★ {formatNumber(product.rating || 5.0)}</span>
            <p className="mt-1 text-xs font-semibold text-green-700">{t("productModal.verifiedSeller")}</p>
          </div>
        </div>

        {/* Product Description */}
        {product.description && (
          <p className="mb-4 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs sm:text-sm leading-relaxed text-slate-600">
            {product.description}
          </p>
        )}

        {/* Pricing Breakdown */}
        <div className="mb-5 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 text-center">
          <div>
            <p className="text-xs text-slate-500">{t("productModal.farmerDirectPrice")}</p>
            <p className="mt-1 text-xl font-extrabold text-green-700">
              {formatPrice(product.price)} <span className="text-xs font-normal">{t("common.perUnit")}</span>
            </p>
          </div>
          <div className="border-l border-slate-200">
            <p className="text-xs text-slate-500">{t("productModal.marketReference")}</p>
            <p className="mt-1 text-xl font-bold text-slate-400 line-through">
              {formatPrice(product.marketPrice || Math.round(product.price * 1.25))} <span className="text-xs font-normal">{t("common.perUnit")}</span>
            </p>
          </div>
        </div>

        {/* Stock Availability Indicator */}
        <div className="mb-5 flex items-center justify-between rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-xs font-semibold text-green-900">
          <span>{t("productModal.inStockFromFarm")}</span>
          <span className={`font-bold ${isOutOfStock ? "text-red-600" : "text-green-800"}`}>
            {isOutOfStock ? (t("common.outOfStock") || "Out of Stock") : `${formatNumber(maxStock)} ${product.unit}`}
          </span>
        </div>

        {/* Added to Cart Feedback State */}
        {addedSuccess ? (
          <div className="rounded-2xl border border-green-200 bg-green-50 p-5 text-center">
            <span className="text-3xl">🧺</span>
            <h3 className="mt-2 text-base font-bold text-green-900">
              {t("cart.itemAddedToast") || "Added to Cart!"}
            </h3>
            <p className="mt-1 text-xs text-green-800">
              {formatNumber(quantity)} {product.unit} {product.name} ({formatPrice(totalPrice)})
            </p>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate("/cart");
                }}
                className="flex-1 rounded-xl bg-green-700 py-3 text-xs font-bold text-white shadow transition hover:bg-green-800"
              >
                🛒 {t("cart.viewCartBtn") || "View Cart & Checkout"}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t("cart.continueShopping") || "Continue Shopping"}
              </button>
            </div>
          </div>
        ) : (
          /* Quantity Selector & Action Buttons */
          <div className="space-y-4">
            {/* Quantity Stepper */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                {t("productModal.quantityToOrder")}
              </label>
              <div className="mt-1.5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setQuantity((prev) => (prev > 1 ? prev - 1 : 1))}
                  disabled={quantity <= 1 || isOutOfStock}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-slate-50 font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  -
                </button>
                <input
                  type="number"
                  min="1"
                  max={maxStock}
                  value={quantity}
                  disabled={isOutOfStock}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10) || 1;
                    setQuantity(Math.max(1, Math.min(val, maxStock)));
                  }}
                  className="h-10 w-24 rounded-xl border border-gray-200 text-center font-bold text-slate-800 outline-none focus:border-green-500"
                />
                <button
                  type="button"
                  onClick={() => setQuantity((prev) => Math.min(prev + 1, maxStock))}
                  disabled={quantity >= maxStock || isOutOfStock}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-slate-50 font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  +
                </button>
                <div className="ml-auto text-right">
                  <span className="text-xs text-slate-500">{t("productModal.totalPrice")}</span>
                  <p className="text-lg font-extrabold text-green-800">{formatPrice(totalPrice)}</p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2.5 sm:flex-row pt-2">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-[#41644A] py-3.5 text-sm font-bold text-white shadow-md shadow-green-800/20 transition hover:bg-[#32503a] disabled:opacity-50"
              >
                <span>🛒</span>
                <span>{t("marketplace.addToCart") || "Add to Cart"}</span>
              </button>

              <button
                type="button"
                onClick={handleBuyNow}
                disabled={isOutOfStock}
                className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-amber-600 py-3.5 text-sm font-bold text-white shadow-md shadow-amber-600/20 transition hover:bg-amber-700 disabled:opacity-50"
              >
                <span>⚡</span>
                <span>{t("productModal.orderDirectlyBtn") || "Buy Now"}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
