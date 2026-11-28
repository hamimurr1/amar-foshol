import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { getImageUrl } from "../services/api";

export default function Cart() {
  const { cart, updateQuantity, removeFromCart, clearCart, subtotal, totalSavings, totalItemCount } = useCart();
  const { user, isAuthenticated, logout } = useAuth();
  const { t, formatPrice, formatNumber } = useLanguage();
  const navigate = useNavigate();

  const isBuyer = user?.role === "buyer";

  const handleCheckoutClick = () => {
    if (!isAuthenticated) {
      navigate("/login?redirect=/checkout", { state: { from: { pathname: "/checkout" } } });
      return;
    }
    if (!isBuyer) {
      handleSwitchToBuyer();
      return;
    }
    navigate("/checkout");
  };

  const handleSwitchToBuyer = async () => {
    await logout();
    navigate("/login?redirect=/checkout", { state: { from: { pathname: "/checkout" } } });
  };

  return (
    <div className="min-h-screen bg-[#FDFCF7] py-8 md:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header Breadcrumb / Title */}
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Link to="/" className="hover:text-green-700">
                {t("navbar.home")}
              </Link>
              <span>/</span>
              <Link to="/marketplace" className="hover:text-green-700">
                {t("navbar.marketplace")}
              </Link>
              <span>/</span>
              <span className="text-green-800 font-bold">{t("cart.title")}</span>
            </div>
            <h1 className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">
              🛒 {t("cart.heading")}
            </h1>
          </div>

          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-bold text-red-600 hover:text-red-800 hover:underline sm:self-end"
            >
              {t("cart.clearCart")}
            </button>
          )}
        </div>

        {/* Role Notice if logged in as Farmer or Admin */}
        {isAuthenticated && !isBuyer && (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-2xl">👨‍🌾</span>
              <div>
                <p className="text-sm font-bold">
                  {t("cart.farmerRoleCheckoutWarning")}
                </p>
                <p className="text-xs text-amber-700">
                  {t("cart.farmerRoleCheckoutHint")}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSwitchToBuyer}
              className="shrink-0 rounded-xl bg-amber-700 px-4 py-2 text-xs font-bold text-white hover:bg-amber-800 transition"
            >
              {t("cart.switchToBuyer")} →
            </button>
          </div>
        )}

        {/* EMPTY STATE */}
        {cart.length === 0 ? (
          <div className="rounded-3xl border border-gray-100 bg-white p-12 text-center shadow-sm">
            <span className="text-6xl">🧺</span>
            <h2 className="mt-4 text-xl font-extrabold text-slate-900 sm:text-2xl">
              {t("cart.emptyTitle")}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              {t("cart.emptySubtitle")}
            </p>
            <Link
              to="/marketplace"
              className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-green-700 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-green-700/20 transition hover:bg-green-800"
            >
              <span>🌾</span>
              <span>{t("cart.browseMarketplace")}</span>
            </Link>
          </div>
        ) : (
          /* ACTIVE CART CONTENT */
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Items Column (8 cols) */}
            <div className="lg:col-span-8 space-y-4">
              <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {t("cart.productsCount", { count: formatNumber(cart.length) })}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {t("cart.totalUnits")}: <strong className="text-slate-800">{formatNumber(totalItemCount)}</strong>
                  </span>
                </div>

                <div className="divide-y divide-gray-100">
                  {cart.map((item) => {
                    const itemTotal = item.price * item.quantity;
                    const isMaxStock = item.quantity >= (item.stock || 9999);

                    return (
                      <div
                        key={item.id}
                        className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        {/* Product Image & Info */}
                        <div className="flex items-center gap-4">
                          <img
                            src={getImageUrl(item.image, "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80")}
                            alt={item.name}
                            className="h-20 w-20 shrink-0 rounded-2xl object-cover bg-green-50 border border-gray-100"
                          />
                          <div>
                            <h3 className="font-bold text-slate-900 sm:text-base">
                              {item.name}
                            </h3>
                            <p className="text-xs text-slate-500">
                              👨‍🌾 {item.farmer} • 📍 {item.location}
                            </p>
                            <p className="mt-1 text-xs font-semibold text-green-700">
                              {formatPrice(item.price)} <span className="text-slate-400">/{item.unit}</span>
                            </p>
                            {item.stock && (
                              <p className="text-[11px] text-slate-400">
                                {t("common.stock")}: {formatNumber(item.stock)} {item.unit}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Quantity Controls & Price */}
                        <div className="flex items-center justify-between gap-6 sm:justify-end">
                          {/* Stepper */}
                          <div className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-slate-50 p-1">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              disabled={item.quantity <= 1}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:opacity-40"
                              title="Decrease"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min="1"
                              max={item.stock || 9999}
                              value={item.quantity}
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10);
                                if (!isNaN(val)) {
                                  updateQuantity(item.id, val);
                                }
                              }}
                              className="w-12 text-center text-sm font-bold text-slate-800 bg-transparent outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              disabled={isMaxStock}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:opacity-40"
                              title={isMaxStock ? "Max stock reached" : "Increase"}
                            >
                              +
                            </button>
                          </div>

                          {/* Subtotal */}
                          <div className="min-w-[80px] text-right">
                            <div className="text-base font-extrabold text-green-800">
                              {formatPrice(itemTotal)}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {formatNumber(item.quantity)} × {formatPrice(item.price)}
                            </div>
                          </div>

                          {/* Remove Button */}
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id)}
                            className="rounded-xl p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                            title={t("cart.remove")}
                          >
                            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Notice Banner */}
              <div className="rounded-2xl border border-green-200 bg-green-50/60 p-4 text-xs text-green-900 flex items-center gap-3">
                <span className="text-xl">🌿</span>
                <p>
                  <strong>{t("cart.directFarmGuarantee")}:</strong> {t("cart.directFarmGuaranteeText")}
                </p>
              </div>
            </div>

            {/* Order Summary Column (4 cols) */}
            <div className="lg:col-span-4">
              <div className="sticky top-24 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900 border-b border-gray-100 pb-3">
                  {t("cart.orderSummary")}
                </h2>

                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>{t("cart.subtotal")}</span>
                    <span className="font-bold text-slate-900">{formatPrice(subtotal)}</span>
                  </div>

                  {totalSavings > 0 && (
                    <div className="flex justify-between text-green-700">
                      <span>{t("cart.marketSavings")}</span>
                      <span className="font-bold">- {formatPrice(totalSavings)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-slate-600">
                    <span>{t("cart.deliveryFee")}</span>
                    <span className="font-bold text-green-700">{t("cart.freeDelivery")}</span>
                  </div>

                  <div className="border-t border-gray-100 pt-3 flex justify-between items-baseline">
                    <span className="text-base font-extrabold text-slate-900">{t("cart.grandTotal")}</span>
                    <div className="text-right">
                      <span className="text-2xl font-black text-green-800">{formatPrice(subtotal)}</span>
                      <p className="text-[10px] text-slate-400">{t("cart.vatIncluded")}</p>
                    </div>
                  </div>
                </div>

                {/* Checkout CTA */}
                {isAuthenticated && !isBuyer ? (
                  <button
                    type="button"
                    onClick={handleSwitchToBuyer}
                    className="mt-6 w-full rounded-2xl bg-amber-700 py-4 font-bold text-white shadow-lg shadow-amber-700/25 transition hover:bg-amber-800 active:scale-[0.99]"
                  >
                    👤 {t("cart.switchToBuyer")} →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCheckoutClick}
                    className="mt-6 w-full rounded-2xl bg-green-700 py-4 font-bold text-white shadow-lg shadow-green-700/25 transition hover:bg-green-800 active:scale-[0.99]"
                  >
                    {t("cart.proceedToCheckout")} →
                  </button>
                )}

                <Link
                  to="/marketplace"
                  className="mt-3 block text-center text-xs font-semibold text-slate-500 hover:text-green-700 hover:underline"
                >
                  ← {t("cart.continueShopping")}
                </Link>

                {/* Security Badge */}
                <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-slate-400 border-t border-gray-100 pt-4">
                  <span>🔒</span>
                  <span>{t("cart.secureDirectCheckout")}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
