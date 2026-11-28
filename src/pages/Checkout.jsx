import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { createOrder, validateCart, getImageUrl } from "../services/api";

const BANGLADESH_DISTRICTS = [
  "Dhaka", "Gazipur", "Narayanganj", "Narsingdi", "Munshiganj", "Tangail", "Faridpur",
  "Chattogram", "Cox's Bazar", "Cumilla", "Chandpur", "Noakhali", "Brahmanbaria",
  "Rajshahi", "Bogura", "Pabna", "Sirajganj", "Natore", "Naogaon", "Dinajpur", "Rangpur",
  "Khulna", "Jessore", "Bagerhat", "Kushtia", "Satkhira",
  "Barisal", "Bhola", "Patuakhali", "Pirojpur",
  "Sylhet", "Moulvibazar", "Habiganj", "Sunamganj",
  "Mymensingh", "Jamalpur", "Netrokona", "Sherpur"
];

export default function Checkout() {
  const { cart, clearCart, subtotal, totalSavings, totalItemCount } = useCart();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const { t, formatPrice, formatNumber } = useLanguage();
  const navigate = useNavigate();

  // Form inputs initialized from user session or user override
  const [nameInput, setNameInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [districtInput, setDistrictInput] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cod");

  // Derived effective customer delivery fields
  const buyerName = nameInput !== "" ? nameInput : (user?.fullName || "");
  const buyerPhone = phoneInput !== "" ? phoneInput : (user?.phone || "");
  const district = districtInput !== "" ? districtInput : (user?.district || "Dhaka");

  // Submission & Validation States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  // Protect route: require buyer auth
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/login?redirect=/checkout", { state: { from: { pathname: "/checkout" } } });
    }
  }, [authLoading, isAuthenticated, navigate]);

  // Validate cart inventory on initial load
  useEffect(() => {
    if (cart.length > 0) {
      const itemsToValidate = cart.map((i) => ({
        productId: i.id || i.productId,
        quantity: i.quantity,
      }));
      validateCart(itemsToValidate).catch((err) => {
        console.warn("Cart validation check:", err.message);
      });
    }
  }, [cart]);

  // Handle Form Submission
  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (cart.length === 0) {
      setErrorMessage(t("checkout.emptyCartError") || "Your cart is empty.");
      return;
    }

    if (!buyerName.trim()) {
      setErrorMessage(t("checkout.nameRequired") || "Please enter recipient name.");
      return;
    }

    if (!buyerPhone.trim()) {
      setErrorMessage(t("checkout.phoneRequired") || "Please enter contact phone number.");
      return;
    }

    if (!deliveryAddress.trim()) {
      setErrorMessage(t("checkout.addressRequired") || "Please enter your full delivery address.");
      return;
    }

    setIsSubmitting(true);

    try {
      const orderPayload = {
        buyerName: buyerName.trim(),
        buyerPhone: buyerPhone.trim(),
        district: district.trim(),
        deliveryAddress: deliveryAddress.trim(),
        paymentMethod: paymentMethod,
        items: cart.map((item) => ({
          productId: item.id || item.productId,
          quantity: item.quantity,
        })),
      };

      const result = await createOrder(orderPayload);

      // Order created successfully! Clear the cart and display confirmation
      clearCart();
      setConfirmedOrder(result.data || result);
    } catch (err) {
      console.error("Order submission error:", err);
      setErrorMessage(err.message || t("checkout.orderFailed") || "Failed to place order. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // If order was successfully created, show confirmation view
  if (confirmedOrder) {
    return (
      <div className="min-h-screen bg-[#FDFCF7] py-12 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl rounded-3xl border border-green-200 bg-white p-8 text-center shadow-xl">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-4xl shadow-inner">
            🎉
          </div>

          <span className="mt-4 inline-block rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">
            {t("checkout.orderSuccessBadge")}
          </span>

          <h1 className="mt-3 text-2xl font-black text-slate-900 sm:text-3xl">
            {t("checkout.orderConfirmedTitle")}
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            {t("checkout.orderConfirmedSubtitle")}
          </p>

          <div className="mt-6 rounded-2xl bg-slate-50 p-6 text-left border border-slate-100 space-y-3">
            <div className="flex justify-between text-xs font-semibold text-slate-500">
              <span>{t("checkout.orderNumber")}</span>
              <span className="font-mono font-bold text-slate-900 text-sm">
                {confirmedOrder.orderNumber || `#${confirmedOrder.orderId}`}
              </span>
            </div>

            <div className="flex justify-between text-xs font-semibold text-slate-500">
              <span>{t("checkout.recipient")}</span>
              <span className="font-bold text-slate-800">
                {confirmedOrder.buyerName} ({confirmedOrder.buyerPhone})
              </span>
            </div>

            <div className="flex justify-between text-xs font-semibold text-slate-500">
              <span>{t("checkout.deliveryLocation")}</span>
              <span className="font-bold text-slate-800 text-right max-w-xs truncate">
                {confirmedOrder.deliveryAddress}, {confirmedOrder.district}
              </span>
            </div>

            <div className="flex justify-between text-xs font-semibold text-slate-500">
              <span>{t("checkout.paymentMethod")}</span>
              <span className="font-bold text-emerald-800 uppercase">
                {t("checkout.codTitle")} (Cash on Delivery)
              </span>
            </div>

            <div className="border-t border-slate-200 pt-3 flex justify-between items-baseline">
              <span className="text-sm font-bold text-slate-800">{t("checkout.totalPaidAtDoor")}</span>
              <span className="text-xl font-extrabold text-green-800">
                {formatPrice(confirmedOrder.totalAmount)}
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              to="/buyer/dashboard"
              className="rounded-2xl bg-green-700 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-green-700/25 transition hover:bg-green-800"
            >
              🛒 {t("checkout.viewInDashboard")}
            </Link>
            <Link
              to="/marketplace"
              className="rounded-2xl border border-gray-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              🌾 {t("checkout.continueShopping")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // If cart is empty, redirect or display notice
  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-[#FDFCF7] py-16 px-4 text-center">
        <div className="mx-auto max-w-md rounded-3xl border border-gray-100 bg-white p-8 shadow-sm">
          <span className="text-5xl">🛒</span>
          <h2 className="mt-4 text-xl font-bold text-slate-900">{t("checkout.emptyCartTitle")}</h2>
          <p className="mt-2 text-sm text-slate-500">{t("checkout.emptyCartDesc")}</p>
          <Link
            to="/marketplace"
            className="mt-6 inline-block rounded-2xl bg-green-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-green-800"
          >
            {t("cart.browseMarketplace")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFCF7] py-8 md:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb / Title */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Link to="/" className="hover:text-green-700">{t("navbar.home")}</Link>
            <span>/</span>
            <Link to="/cart" className="hover:text-green-700">{t("cart.title")}</Link>
            <span>/</span>
            <span className="text-green-800 font-bold">{t("checkout.title")}</span>
          </div>
          <h1 className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">
            📦 {t("checkout.heading")}
          </h1>
        </div>

        {errorMessage && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-center gap-3">
            <span className="text-xl">⚠️</span>
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmitOrder}>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Form Fields (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              {/* Delivery Address Section */}
              <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-2 border-b border-gray-100 pb-3">
                  <span className="text-xl">📍</span>
                  <h2 className="text-lg font-bold text-slate-900">
                    {t("checkout.deliveryInformation")}
                  </h2>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                      {t("checkout.fullName")} *
                    </label>
                    <input
                      type="text"
                      required
                      value={buyerName}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="e.g. Tanvir Ahmed"
                      className="mt-1.5 w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                        {t("checkout.phoneNumber")} *
                      </label>
                      <input
                        type="tel"
                        required
                        value={buyerPhone}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        placeholder="e.g. 01810000001"
                        className="mt-1.5 w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                        {t("checkout.district")} *
                      </label>
                      <select
                        value={district}
                        onChange={(e) => setDistrictInput(e.target.value)}
                        className="mt-1.5 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100"
                      >
                        {BANGLADESH_DISTRICTS.map((dist) => (
                          <option key={dist} value={dist}>
                            {dist}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                      {t("checkout.fullAddress")} *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder={t("checkout.addressPlaceholder") || "House number, road number, area, landmark"}
                      className="mt-1.5 w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100"
                    />
                  </div>
                </div>
              </div>

              {/* Payment Method Section */}
              <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-2 border-b border-gray-100 pb-3">
                  <span className="text-xl">💳</span>
                  <h2 className="text-lg font-bold text-slate-900">
                    {t("checkout.paymentMethodHeading")}
                  </h2>
                </div>

                <div className="space-y-3">
                  {/* Option 1: Cash on Delivery (ACTIVE & SELECTABLE) */}
                  <label
                    htmlFor="payment-method-cod"
                    onClick={() => setPaymentMethod("cod")}
                    className={`flex items-start gap-4 rounded-2xl border p-4 cursor-pointer transition select-none ${
                      paymentMethod === "cod"
                        ? "border-green-600 bg-green-50/60 ring-2 ring-green-600/20 shadow-sm"
                        : "border-gray-200 hover:border-green-300 bg-white"
                    }`}
                  >
                    <div className="pt-0.5">
                      <input
                        id="payment-method-cod"
                        type="radio"
                        name="paymentMethod"
                        value="cod"
                        checked={paymentMethod === "cod"}
                        onChange={() => setPaymentMethod("cod")}
                        className="h-4 w-4 text-green-600 focus:ring-green-500 cursor-pointer accent-green-600"
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-slate-900 text-sm sm:text-base">
                          💵 {t("checkout.codTitle")}
                        </span>
                        <span className="rounded-full bg-green-700 px-2.5 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
                          ✓ {t("checkout.recommendedBadge") || "Active"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                        {t("checkout.codDescription")}
                      </p>
                    </div>
                  </label>

                  {/* Option 2: bKash / Nagad / Cards (GATEWAY IN PROGRESS) */}
                  <div className="flex items-start gap-4 rounded-2xl border border-dashed border-gray-200 p-4 bg-slate-50/70 opacity-70 cursor-not-allowed select-none">
                    <div className="pt-0.5">
                      <input
                        type="radio"
                        name="paymentMethod"
                        disabled
                        className="h-4 w-4 text-gray-300 cursor-not-allowed"
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-500 text-sm">
                          📱 bKash / Nagad / Online Cards
                        </span>
                        <span className="rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-bold">
                          {t("checkout.gatewayComingSoon")}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                        {t("checkout.gatewayNote")}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Order Summary Column (5 cols) */}
            <div className="lg:col-span-5">
              <div className="sticky top-24 rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
                  <h2 className="text-lg font-bold text-slate-900">
                    {t("checkout.orderItemsTitle")}
                  </h2>
                  <span className="text-xs font-semibold text-slate-500">
                    {formatNumber(totalItemCount)} {t("checkout.unitsTotal")}
                  </span>
                </div>

                {/* Items List */}
                <div className="max-h-72 overflow-y-auto divide-y divide-gray-100 pr-1">
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center gap-3 py-3">
                      <img
                        src={getImageUrl(item.image, "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80")}
                        alt={item.name}
                        className="h-12 w-12 shrink-0 rounded-xl object-cover bg-green-50 border border-gray-100"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-slate-900 text-xs truncate">{item.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {formatNumber(item.quantity)} {item.unit} × {formatPrice(item.price)}
                        </p>
                      </div>
                      <span className="font-bold text-green-800 text-sm">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Calculations */}
                <div className="mt-4 border-t border-gray-100 pt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between text-slate-600 text-xs">
                    <span>{t("cart.subtotal")}</span>
                    <span className="font-bold text-slate-800">{formatPrice(subtotal)}</span>
                  </div>

                  {totalSavings > 0 && (
                    <div className="flex justify-between text-green-700 text-xs">
                      <span>{t("cart.marketSavings")}</span>
                      <span className="font-bold">- {formatPrice(totalSavings)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-slate-600 text-xs">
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

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-green-700 py-4 font-bold text-white shadow-lg shadow-green-700/25 transition hover:bg-green-800 disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>{t("checkout.placingOrder")}</span>
                    </>
                  ) : (
                    <span>{t("checkout.confirmOrderButton")} ({formatPrice(subtotal)})</span>
                  )}
                </button>

                <p className="mt-3 text-center text-[11px] text-slate-400">
                  {t("checkout.termsNotice")}
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
