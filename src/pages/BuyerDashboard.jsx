import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import {
  CurrencyIcon,
  ShoppingBagIcon,
  ClockIcon,
  CheckCircleIcon,
  CheckBadgeIcon,
  TruckIcon,
  AlertTriangleIcon,
  XCircleIcon,
  MapPinIcon,
  PhoneIcon,
  UserIcon,
  CalendarIcon,
  FilterIcon,
  ArrowRightIcon,
  TrendingUpIcon,
  RefreshIcon,
} from "../components/DashboardIcons";
import { fetchBuyerStats, fetchBuyerOrders, cancelBuyerOrder, getImageUrl } from "../services/api";

export default function BuyerDashboard() {
  const { user } = useAuth();
  const { t, formatPrice, formatNumber, formatDate } = useLanguage();

  // Active tab: "overview" | "orders" | "tracking" | "profile"
  const [activeTab, setActiveTab] = useState("overview");

  // State for metrics & data
  const [stats, setStats] = useState({
    totalOrders: 0,
    pendingOrders: 0,
    confirmedOrders: 0,
    shippedOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    totalSpent: 0,
  });
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedTrackingOrderId, setSelectedTrackingOrderId] = useState(null);
  const [reloadIndex, setReloadIndex] = useState(0);

  // Loading & error states
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successToast, setSuccessToast] = useState("");

  // Load buyer dashboard data
  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      try {
        const [statsData, ordersData] = await Promise.all([
          fetchBuyerStats(),
          fetchBuyerOrders({ status: statusFilter }),
        ]);
        if (!isCancelled) {
          setStats(statsData);
          setOrders(ordersData);
          // Auto select first order for tracking if none selected
          if (!selectedTrackingOrderId && ordersData.length > 0) {
            setSelectedTrackingOrderId(ordersData[0].id);
          }
          setErrorMessage("");
          setLoading(false);
        }
      } catch (err) {
        if (!isCancelled) {
          console.error("Failed to load buyer dashboard data:", err);
          setErrorMessage(err.message || t("common.error"));
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      isCancelled = true;
    };
  }, [statusFilter, reloadIndex, t, selectedTrackingOrderId]);

  const refreshData = () => {
    setReloadIndex((prev) => prev + 1);
  };

  const showToast = (message) => {
    setSuccessToast(message);
    setTimeout(() => {
      setSuccessToast("");
    }, 3500);
  };

  // Buyer cancels pending order
  const handleCancelOrder = async (orderId) => {
    const confirmPrompt =
      t("buyerDashboard.orders.confirmCancel") ||
      "Are you sure you want to cancel this pending order? Product stock will be returned to the farmer.";
    if (!window.confirm(confirmPrompt)) {
      return;
    }
    setActionLoadingId(orderId);
    try {
      await cancelBuyerOrder(orderId);
      showToast("Order cancelled successfully.");
      refreshData();
    } catch (err) {
      alert(err.message || t("common.error"));
    } finally {
      setActionLoadingId(null);
    }
  };

  // Status Badge styling helper
  const getStatusBadge = (status) => {
    switch (status) {
      case "pending":
        return {
          bg: "bg-amber-50 text-amber-700 border-amber-200/80 ring-1 ring-amber-400/20",
          icon: <ClockIcon className="w-3.5 h-3.5" />,
          label: t("farmerDashboard.statuses.pending", "Pending"),
        };
      case "confirmed":
        return {
          bg: "bg-blue-50 text-blue-700 border-blue-200/80 ring-1 ring-blue-400/20",
          icon: <CheckBadgeIcon className="w-3.5 h-3.5" />,
          label: t("farmerDashboard.statuses.confirmed", "Confirmed"),
        };
      case "shipped":
        return {
          bg: "bg-purple-50 text-purple-700 border-purple-200/80 ring-1 ring-purple-400/20",
          icon: <TruckIcon className="w-3.5 h-3.5" />,
          label: t("farmerDashboard.statuses.shipped", "Shipped"),
        };
      case "delivered":
        return {
          bg: "bg-emerald-50 text-emerald-800 border-emerald-200/80 ring-1 ring-emerald-400/20",
          icon: <CheckCircleIcon className="w-3.5 h-3.5" />,
          label: t("farmerDashboard.statuses.delivered", "Delivered"),
        };
      case "cancelled":
        return {
          bg: "bg-rose-50 text-rose-700 border-rose-200/80 ring-1 ring-rose-400/20",
          icon: <XCircleIcon className="w-3.5 h-3.5" />,
          label: t("farmerDashboard.statuses.cancelled", "Cancelled"),
        };
      default:
        return {
          bg: "bg-slate-50 text-slate-700 border-slate-200 ring-1 ring-slate-400/20",
          icon: <ClockIcon className="w-3.5 h-3.5" />,
          label: status,
        };
    }
  };

  // Currently selected order for Order Tracking tab
  const trackedOrder = useMemo(() => {
    if (!orders || orders.length === 0) return null;
    if (selectedTrackingOrderId) {
      const match = orders.find((o) => o.id === selectedTrackingOrderId);
      if (match) return match;
    }
    return orders[0];
  }, [orders, selectedTrackingOrderId]);

  // Stepper steps computation
  const getStepStatus = (orderStatus, stepName) => {
    if (orderStatus === "cancelled") return "cancelled";
    const hierarchy = ["pending", "confirmed", "shipped", "delivered"];
    const currentIdx = hierarchy.indexOf(orderStatus);
    const stepIdx = hierarchy.indexOf(stepName);

    if (currentIdx > stepIdx) return "completed";
    if (currentIdx === stepIdx) return "current";
    return "upcoming";
  };

  return (
    <div className="min-h-screen bg-[#F7F8F5] text-slate-800 antialiased pb-16">
      {/* Toast Notification */}
      {successToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-xl bg-[#41644A] px-4 py-3 text-sm font-semibold text-white shadow-xl shadow-green-950/20 animate-fade-in">
          <CheckCircleIcon className="w-5 h-5 text-emerald-300" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Modern Dashboard Header */}
      <header className="border-b border-stone-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            {/* Buyer Profile Info */}
            <div className="flex items-center gap-4">
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#EBE1D1] text-2xl font-black text-[#41644A] shadow-inner ring-2 ring-[#41644A]/10">
                {user?.profileImage ? (
                  <img
                    src={getImageUrl(user.profileImage)}
                    alt={user?.fullName || "Buyer"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  user?.fullName ? user.fullName.charAt(0).toUpperCase() : "🛒"
                )}
                <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 ring-2 ring-white">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                </span>
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                    {user?.fullName || t("buyerDashboard.title")}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/80 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                    <ShoppingBagIcon className="w-3 h-3 text-emerald-700" />
                    {t("buyerDashboard.verifiedBuyer", "Verified Buyer")}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <MapPinIcon className="w-3.5 h-3.5 text-stone-400" />
                    {user?.district || "Dhaka, Bangladesh"}
                  </span>
                  {user?.phone && (
                    <span className="flex items-center gap-1">
                      <PhoneIcon className="w-3.5 h-3.5 text-stone-400" />
                      {user.phone}
                    </span>
                  )}
                  <span className="text-stone-400 hidden sm:inline">•</span>
                  <span className="text-stone-500 font-medium">
                    {t("buyerDashboard.welcomeSubtitle")}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-center">
              <Link
                to="/marketplace"
                className="inline-flex items-center gap-2 rounded-xl bg-[#41644A] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#324f3a] hover:shadow active:scale-95 sm:text-sm"
              >
                <ShoppingBagIcon className="w-4 h-4" />
                <span>{t("buyerDashboard.browseMarketplace", "Browse Marketplace")}</span>
              </Link>

              <button
                type="button"
                onClick={refreshData}
                title={t("common.retry", "Refresh")}
                className="rounded-xl border border-stone-200 bg-white p-2.5 text-slate-600 transition hover:bg-stone-50 hover:text-slate-900"
              >
                <RefreshIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="mt-6 -mb-px flex gap-2 overflow-x-auto pb-1 scrollbar-none border-b border-stone-200">
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                activeTab === "overview"
                  ? "border-[#41644A] text-[#41644A]"
                  : "border-transparent text-slate-500 hover:border-stone-300 hover:text-slate-800"
              }`}
            >
              <TrendingUpIcon className="w-4 h-4" />
              <span>{t("buyerDashboard.tabs.overview")}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("orders")}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                activeTab === "orders"
                  ? "border-[#41644A] text-[#41644A]"
                  : "border-transparent text-slate-500 hover:border-stone-300 hover:text-slate-800"
              }`}
            >
              <ShoppingBagIcon className="w-4 h-4" />
              <span>{t("buyerDashboard.tabs.orders")}</span>
              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                {formatNumber(orders.length)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("tracking")}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                activeTab === "tracking"
                  ? "border-[#41644A] text-[#41644A]"
                  : "border-transparent text-slate-500 hover:border-stone-300 hover:text-slate-800"
              }`}
            >
              <TruckIcon className="w-4 h-4" />
              <span>{t("buyerDashboard.tabs.tracking", "Order Tracking")}</span>
              {stats.pendingOrders > 0 && (
                <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white">
                  {formatNumber(stats.pendingOrders)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                activeTab === "profile"
                  ? "border-[#41644A] text-[#41644A]"
                  : "border-transparent text-slate-500 hover:border-stone-300 hover:text-slate-800"
              }`}
            >
              <UserIcon className="w-4 h-4" />
              <span>{t("buyerDashboard.tabs.profile")}</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Dashboard Body */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-800 sm:text-sm">
            <div className="flex items-center gap-2">
              <AlertTriangleIcon className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={refreshData}
              className="rounded-lg bg-rose-100 px-3 py-1 font-bold text-rose-900 hover:bg-rose-200"
            >
              {t("common.retry")}
            </button>
          </div>
        )}

        {/* =========================================================================
            TAB 1: OVERVIEW
           ========================================================================= */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Compact 5-Metric Statistics Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {/* Card 1: Total Orders */}
              <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm transition hover:shadow">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {t("buyerDashboard.stats.totalOrders")}
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#41644A]/10 text-[#41644A]">
                    <ShoppingBagIcon className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-xl font-black text-slate-900 sm:text-2xl">
                  {loading ? (
                    <div className="h-7 w-12 bg-slate-100 rounded animate-pulse" />
                  ) : (
                    formatNumber(stats.totalOrders)
                  )}
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {formatNumber(orders.length)} items ordered
                </p>
              </div>

              {/* Card 2: Pending Orders */}
              <div
                className={`rounded-2xl border p-4 shadow-sm transition hover:shadow ${
                  stats.pendingOrders > 0
                    ? "border-amber-300 bg-amber-50/40"
                    : "border-stone-200/80 bg-white"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {t("buyerDashboard.stats.pendingOrders")}
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                    <ClockIcon className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-xl font-black text-slate-900 sm:text-2xl">
                  {loading ? (
                    <div className="h-7 w-12 bg-slate-100 rounded animate-pulse" />
                  ) : (
                    formatNumber(stats.pendingOrders)
                  )}
                </div>
                <p className="mt-1 text-[11px] text-amber-700 font-semibold">
                  {t("buyerDashboard.stats.pendingDesc")}
                </p>
              </div>

              {/* Card 3: Confirmed Orders */}
              <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm transition hover:shadow">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {t("buyerDashboard.stats.confirmedOrders", "Confirmed Orders")}
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                    <CheckBadgeIcon className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-xl font-black text-slate-900 sm:text-2xl">
                  {loading ? (
                    <div className="h-7 w-12 bg-slate-100 rounded animate-pulse" />
                  ) : (
                    formatNumber(stats.confirmedOrders)
                  )}
                </div>
                <p className="mt-1 text-[11px] text-blue-700 font-medium">
                  {t("buyerDashboard.stats.confirmedDesc")}
                </p>
              </div>

              {/* Card 4: Delivered Orders */}
              <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm transition hover:shadow">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {t("buyerDashboard.stats.deliveredOrders", "Delivered Orders")}
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                    <CheckCircleIcon className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-xl font-black text-slate-900 sm:text-2xl">
                  {loading ? (
                    <div className="h-7 w-12 bg-slate-100 rounded animate-pulse" />
                  ) : (
                    formatNumber(stats.completedOrders)
                  )}
                </div>
                <p className="mt-1 text-[11px] text-emerald-700 font-medium">
                  ✓ {t("buyerDashboard.stats.deliveredDesc")}
                </p>
              </div>

              {/* Card 5: Total Spending */}
              <div className="col-span-2 sm:col-span-1 rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm transition hover:shadow">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {t("buyerDashboard.stats.totalSpent")}
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                    <CurrencyIcon className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-xl font-black text-slate-900 sm:text-2xl">
                  {loading ? (
                    <div className="h-7 w-20 bg-slate-100 rounded animate-pulse" />
                  ) : (
                    formatPrice(stats.totalSpent)
                  )}
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {t("buyerDashboard.stats.spentDesc")}
                </p>
              </div>
            </div>

            {/* Active Order Live Tracker Spotlight (if any order is active) */}
            {trackedOrder && (
              <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm">
                <div className="mb-4 flex flex-col gap-2 border-b border-stone-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#41644A]">
                      {t("buyerDashboard.tracking.heading", "Live Order Tracking")}
                    </span>
                    <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                      {trackedOrder.orderNumber || `#${trackedOrder.id}`}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTrackingOrderId(trackedOrder.id);
                      setActiveTab("tracking");
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#41644A] hover:underline"
                  >
                    <span>{t("buyerDashboard.orders.trackOrderBtn", "Track Order")}</span>
                    <ArrowRightIcon className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Progress Stepper */}
                <div className="py-2">
                  <div className="grid grid-cols-4 gap-2 text-center">
                    {/* Step 1: Pending */}
                    <div className="flex flex-col items-center">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${
                          getStepStatus(trackedOrder.status, "pending") === "cancelled"
                            ? "bg-rose-100 text-rose-700"
                            : getStepStatus(trackedOrder.status, "pending") === "completed"
                            ? "bg-emerald-600 text-white"
                            : "bg-[#41644A] text-white ring-4 ring-[#41644A]/10"
                        }`}
                      >
                        ✓
                      </div>
                      <p className="mt-2 text-[11px] font-bold text-slate-800">
                        {t("buyerDashboard.tracking.steps.pendingTitle")}
                      </p>
                    </div>

                    {/* Step 2: Confirmed */}
                    <div className="flex flex-col items-center">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${
                          getStepStatus(trackedOrder.status, "confirmed") === "cancelled"
                            ? "bg-stone-100 text-stone-400"
                            : getStepStatus(trackedOrder.status, "confirmed") === "completed"
                            ? "bg-emerald-600 text-white"
                            : getStepStatus(trackedOrder.status, "confirmed") === "current"
                            ? "bg-blue-600 text-white ring-4 ring-blue-500/10"
                            : "bg-stone-100 text-stone-400"
                        }`}
                      >
                        {getStepStatus(trackedOrder.status, "confirmed") === "completed" ? "✓" : "2"}
                      </div>
                      <p className="mt-2 text-[11px] font-semibold text-slate-700">
                        {t("buyerDashboard.tracking.steps.confirmedTitle")}
                      </p>
                    </div>

                    {/* Step 3: Shipped */}
                    <div className="flex flex-col items-center">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${
                          getStepStatus(trackedOrder.status, "shipped") === "cancelled"
                            ? "bg-stone-100 text-stone-400"
                            : getStepStatus(trackedOrder.status, "shipped") === "completed"
                            ? "bg-emerald-600 text-white"
                            : getStepStatus(trackedOrder.status, "shipped") === "current"
                            ? "bg-purple-600 text-white ring-4 ring-purple-500/10"
                            : "bg-stone-100 text-stone-400"
                        }`}
                      >
                        {getStepStatus(trackedOrder.status, "shipped") === "completed" ? "✓" : "3"}
                      </div>
                      <p className="mt-2 text-[11px] font-semibold text-slate-700">
                        {t("buyerDashboard.tracking.steps.shippedTitle")}
                      </p>
                    </div>

                    {/* Step 4: Delivered */}
                    <div className="flex flex-col items-center">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${
                          trackedOrder.status === "delivered"
                            ? "bg-emerald-600 text-white ring-4 ring-emerald-500/10"
                            : "bg-stone-100 text-stone-400"
                        }`}
                      >
                        {trackedOrder.status === "delivered" ? "✓" : "4"}
                      </div>
                      <p className="mt-2 text-[11px] font-semibold text-slate-700">
                        {t("buyerDashboard.tracking.steps.deliveredTitle")}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Recent Orders Overview */}
            <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                    {t("buyerDashboard.orders.heading")}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {t("buyerDashboard.orders.subheading")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("orders")}
                  className="text-xs font-bold text-[#41644A] hover:underline"
                >
                  {t("marketplace.viewDetails")} →
                </button>
              </div>

              {loading ? (
                <div className="divide-y divide-stone-100">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="flex items-center justify-between py-3.5 animate-pulse">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-11 rounded-xl bg-stone-200" />
                        <div className="space-y-1.5">
                          <div className="h-3.5 w-32 bg-stone-200 rounded" />
                          <div className="h-2.5 w-24 bg-stone-100 rounded" />
                        </div>
                      </div>
                      <div className="h-4 w-16 bg-stone-200 rounded" />
                    </div>
                  ))}
                </div>
              ) : orders.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <ShoppingBagIcon className="mx-auto w-12 h-12 text-stone-300" />
                  <p className="mt-2 text-xs font-semibold text-slate-600">
                    {t("buyerDashboard.orders.emptyTitle")}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {t("buyerDashboard.orders.emptyDesc")}
                  </p>
                  <Link
                    to="/marketplace"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#41644A] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#34523b] transition"
                  >
                    <ShoppingBagIcon className="w-3.5 h-3.5" />
                    <span>{t("buyerDashboard.orders.browseMarketplace")}</span>
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-stone-100">
                  {orders.slice(0, 5).map((order) => {
                    const badge = getStatusBadge(order.status);
                    return (
                      <div
                        key={order.id}
                        className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={getImageUrl(
                              order.productImage || order.items?.[0]?.productImage,
                              "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80"
                            )}
                            alt={order.productName || order.items?.[0]?.productName || "Crop"}
                            className="h-11 w-11 rounded-xl object-cover border border-stone-100 bg-stone-50"
                          />
                          <div>
                            <p className="font-bold text-slate-900 text-xs sm:text-sm">
                              {order.productName || order.items?.[0]?.productName}
                              {order.items && order.items.length > 1 && (
                                <span className="ml-1 text-[11px] text-slate-400 font-normal">
                                  +{order.items.length - 1} more
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              👨‍🌾 {order.farmerName || order.items?.[0]?.farmerName} • 📍{" "}
                              {order.farmerDistrict || order.items?.[0]?.farmerDistrict}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-4 sm:justify-end">
                          <div className="text-right">
                            <p className="font-black text-slate-900 text-xs sm:text-sm">
                              {formatPrice(order.totalPrice)}
                            </p>
                            <p className="text-[11px] text-slate-400 font-mono">
                              {order.orderNumber || `#${order.id}`}
                            </p>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.bg}`}
                          >
                            {badge.icon}
                            {badge.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: MY ORDERS
           ========================================================================= */}
        {activeTab === "orders" && (
          <div className="space-y-5">
            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-stone-200/80 bg-white p-3 shadow-sm">
              <span className="text-[11px] font-bold text-slate-500 uppercase mr-2 flex items-center gap-1">
                <FilterIcon className="w-3.5 h-3.5 text-stone-400" />
                {t("marketplace.filterLabel")}
              </span>
              {["All", "pending", "confirmed", "shipped", "delivered", "cancelled"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                    statusFilter === st
                      ? "bg-[#41644A] text-white shadow-sm"
                      : "bg-stone-100/75 text-slate-600 hover:bg-stone-200"
                  }`}
                >
                  {st === "All"
                    ? t("buyerDashboard.orders.allStatuses")
                    : t(`farmerDashboard.statuses.${st}`, st)}
                </button>
              ))}
            </div>

            {/* Orders Cards List */}
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="rounded-2xl border border-stone-200/80 bg-white p-5 animate-pulse"
                  >
                    <div className="flex justify-between border-b border-stone-100 pb-3">
                      <div className="h-4 w-28 bg-stone-200 rounded" />
                      <div className="h-4 w-20 bg-stone-200 rounded" />
                    </div>
                    <div className="mt-4 flex items-center gap-3.5">
                      <div className="h-14 w-14 rounded-2xl bg-stone-200" />
                      <div className="space-y-2 flex-1">
                        <div className="h-4 w-1/3 bg-stone-200 rounded" />
                        <div className="h-3 w-1/4 bg-stone-100 rounded" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : orders.length === 0 ? (
              <div className="rounded-2xl border border-stone-200/80 bg-white py-16 text-center text-slate-500 shadow-sm">
                <ShoppingBagIcon className="mx-auto w-12 h-12 text-stone-300" />
                <h3 className="mt-3 text-base font-bold text-slate-800">
                  {t("buyerDashboard.orders.emptyTitle")}
                </h3>
                <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                  {t("buyerDashboard.orders.emptyDesc")}
                </p>
                <Link
                  to="/marketplace"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#41644A] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#34523b] transition"
                >
                  <ShoppingBagIcon className="w-4 h-4" />
                  <span>{t("buyerDashboard.orders.browseMarketplace")}</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => {
                  const badge = getStatusBadge(order.status);
                  const isPending = order.status === "pending";
                  const orderItems =
                    order.items && order.items.length > 0
                      ? order.items
                      : [
                          {
                            itemId: order.id,
                            productId: order.productId,
                            productName: order.productName,
                            productImage: order.productImage,
                            unitPrice: order.unitPrice,
                            quantity: order.quantity,
                            totalPrice: order.totalPrice,
                            unit: order.unit,
                            farmerName: order.farmerName,
                            farmerDistrict: order.farmerDistrict,
                            farmerPhone: order.farmerPhone,
                            status: order.status,
                          },
                        ];

                  return (
                    <div
                      key={order.id}
                      className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm transition hover:shadow-md"
                    >
                      {/* Order Card Header */}
                      <div className="flex flex-col gap-2.5 border-b border-stone-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-xs font-black tracking-wide text-slate-900 bg-stone-100 px-2.5 py-1 rounded-md">
                            {order.orderNumber || `#${order.id}`}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${badge.bg}`}
                          >
                            {badge.icon}
                            {badge.label}
                          </span>
                          <span className="text-xs text-slate-400 flex items-center gap-1">
                            <CalendarIcon className="w-3.5 h-3.5" />
                            {formatDate ? formatDate(order.createdAt) : order.createdAt}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <span className="text-[11px] text-slate-400 font-medium">
                              {t("cart.grandTotal")}:
                            </span>
                            <span className="text-base font-black text-[#41644A] ml-2">
                              {formatPrice(order.totalPrice)}
                            </span>
                          </div>

                          {/* Quick Track Button */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTrackingOrderId(order.id);
                              setActiveTab("tracking");
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-stone-100 transition"
                          >
                            <TruckIcon className="w-3.5 h-3.5" />
                            <span>{t("buyerDashboard.orders.trackOrderBtn", "Track")}</span>
                          </button>

                          {/* Cancel Order: Only when pending */}
                          {isPending && (
                            <button
                              type="button"
                              disabled={actionLoadingId === order.id}
                              onClick={() => handleCancelOrder(order.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition disabled:opacity-50"
                            >
                              <XCircleIcon className="w-3.5 h-3.5" />
                              <span>{t("buyerDashboard.orders.cancelOrder")}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Itemized Produce List */}
                      <div className="mt-3 divide-y divide-stone-100">
                        {orderItems.map((item, idx) => (
                          <div
                            key={item.itemId || idx}
                            className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="flex items-center gap-3">
                              <img
                                src={getImageUrl(
                                  item.productImage,
                                  "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80"
                                )}
                                alt={item.productName}
                                className="h-12 w-12 shrink-0 rounded-xl object-cover border border-stone-200 bg-stone-50"
                              />
                              <div>
                                <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                                  {item.productName}
                                </h4>
                                <p className="text-[11px] text-slate-500">
                                  👨‍🌾 {item.farmerName} • 📍 {item.farmerDistrict}
                                  {item.farmerPhone ? ` • 📞 ${item.farmerPhone}` : ""}
                                </p>
                                <p className="text-xs font-semibold text-[#41644A]">
                                  {formatPrice(item.unitPrice)} /{item.unit}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-4 sm:justify-end">
                              <div className="text-right">
                                <span className="text-[11px] text-slate-400">
                                  {t("farmerDashboard.orders.colQuantity")}
                                </span>
                                <p className="font-bold text-slate-800 text-xs sm:text-sm">
                                  {formatNumber(item.quantity)} {item.unit}
                                </p>
                              </div>
                              <div className="text-right min-w-[70px]">
                                <span className="text-[11px] text-slate-400">
                                  {t("cart.subtotal")}
                                </span>
                                <p className="font-black text-slate-900 text-xs sm:text-sm">
                                  {formatPrice(item.totalPrice)}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Delivery and Payment Footer */}
                      <div className="mt-3 rounded-xl bg-stone-50/80 p-3 text-xs text-slate-600 border border-stone-200/60 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-1.5">
                          <MapPinIcon className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                          <span className="text-[11px] text-slate-600">
                            <strong>{t("productModal.deliveryAddress")}:</strong>{" "}
                            {order.deliveryAddress}
                            {order.district ? `, ${order.district}` : ""}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-emerald-800 font-bold text-[11px]">
                          <span>💵</span>
                          <span>
                            {t("checkout.codTitle")} •{" "}
                            {order.paymentStatus === "paid" ? "✓ Paid" : "Unpaid (Upon Delivery)"}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 3: ORDER TRACKING (VISUAL STEP-BY-STEP PROGRESS)
           ========================================================================= */}
        {activeTab === "tracking" && (
          <div className="space-y-6">
            {loading ? (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 animate-pulse">
                <div className="lg:col-span-4 space-y-3">
                  <div className="h-4 w-32 bg-stone-200 rounded" />
                  <div className="space-y-2">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="rounded-xl border border-stone-200/80 bg-white p-3 space-y-2"
                      >
                        <div className="h-3.5 w-24 bg-stone-200 rounded" />
                        <div className="h-3 w-3/4 bg-stone-100 rounded" />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="lg:col-span-8">
                  <div className="rounded-2xl border border-stone-200/80 bg-white p-6 space-y-6">
                    <div className="h-6 w-1/3 bg-stone-200 rounded" />
                    <div className="h-24 w-full bg-stone-100 rounded-xl" />
                  </div>
                </div>
              </div>
            ) : orders.length === 0 ? (
              <div className="rounded-2xl border border-stone-200/80 bg-white py-16 text-center text-slate-500 shadow-sm">
                <TruckIcon className="mx-auto w-12 h-12 text-stone-300" />
                <h3 className="mt-3 text-base font-bold text-slate-800">
                  {t("buyerDashboard.tracking.noOrdersToTrack", "No active orders to track")}
                </h3>
                <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                  {t("buyerDashboard.orders.emptyDesc")}
                </p>
                <Link
                  to="/marketplace"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#41644A] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#34523b] transition"
                >
                  <ShoppingBagIcon className="w-4 h-4" />
                  <span>{t("buyerDashboard.orders.browseMarketplace")}</span>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Orders List Selector (4 cols) */}
                <div className="lg:col-span-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {t("buyerDashboard.tracking.selectOrderPrompt", "Select an order to track:")}
                  </h3>

                  <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                    {orders.map((o) => {
                      const isSelected = (trackedOrder?.id || orders[0]?.id) === o.id;
                      const badge = getStatusBadge(o.status);

                      return (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => setSelectedTrackingOrderId(o.id)}
                          className={`w-full text-left rounded-xl border p-3 transition ${
                            isSelected
                              ? "border-[#41644A] bg-[#41644A]/5 ring-1 ring-[#41644A]/30"
                              : "border-stone-200/80 bg-white hover:bg-stone-50"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-bold text-slate-800">
                              {o.orderNumber || `#${o.id}`}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.bg}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-bold text-slate-900 truncate">
                            {o.productName || o.items?.[0]?.productName}
                          </p>
                          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                            <span>{formatDate ? formatDate(o.createdAt) : o.createdAt}</span>
                            <span className="font-black text-[#41644A]">
                              {formatPrice(o.totalPrice)}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Order Detailed Tracking Stepper (8 cols) */}
                <div className="lg:col-span-8">
                  {trackedOrder && (
                    <div className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm space-y-6">
                      {/* Order Details Header */}
                      <div className="flex flex-col gap-2 border-b border-stone-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-base font-black text-slate-900">
                              {trackedOrder.orderNumber || `#${trackedOrder.id}`}
                            </h2>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                                getStatusBadge(trackedOrder.status).bg
                              }`}
                            >
                              {getStatusBadge(trackedOrder.status).icon}
                              {getStatusBadge(trackedOrder.status).label}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            {t("buyerDashboard.orders.placedOn")}:{" "}
                            <strong>
                              {formatDate
                                ? formatDate(trackedOrder.createdAt)
                                : trackedOrder.createdAt}
                            </strong>
                          </p>
                        </div>

                        <div className="text-left sm:text-right">
                          <span className="text-xs text-slate-400">{t("cart.grandTotal")}</span>
                          <p className="text-xl font-black text-[#41644A]">
                            {formatPrice(trackedOrder.totalPrice)}
                          </p>
                        </div>
                      </div>

                      {/* Visual Stepper Timeline */}
                      {trackedOrder.status === "cancelled" ? (
                        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-center">
                          <XCircleIcon className="mx-auto w-10 h-10 text-rose-600" />
                          <h4 className="mt-2 text-sm font-bold text-rose-900">
                            {t("buyerDashboard.tracking.steps.cancelledTitle")}
                          </h4>
                          <p className="mt-1 text-xs text-rose-700">
                            {t("buyerDashboard.tracking.steps.cancelledDesc")}
                          </p>
                        </div>
                      ) : (
                        <div className="py-4">
                          <div className="relative">
                            {/* Connecting Line */}
                            <div className="absolute top-5 left-6 right-6 h-1 bg-stone-200 -z-0 hidden sm:block" />

                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 relative z-10">
                              {/* Step 1: Pending */}
                              <div className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2">
                                <div
                                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                                    getStepStatus(trackedOrder.status, "pending") === "completed"
                                      ? "bg-emerald-600 text-white shadow-sm"
                                      : "bg-[#41644A] text-white ring-4 ring-[#41644A]/10 shadow-sm"
                                  }`}
                                >
                                  ✓
                                </div>
                                <div>
                                  <h4 className="text-xs font-bold text-slate-900">
                                    {t("buyerDashboard.tracking.steps.pendingTitle")}
                                  </h4>
                                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                                    {t("buyerDashboard.tracking.steps.pendingDesc")}
                                  </p>
                                </div>
                              </div>

                              {/* Step 2: Confirmed */}
                              <div className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2">
                                <div
                                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold transition ${
                                    getStepStatus(trackedOrder.status, "confirmed") === "completed"
                                      ? "bg-emerald-600 text-white shadow-sm"
                                      : getStepStatus(trackedOrder.status, "confirmed") === "current"
                                      ? "bg-blue-600 text-white ring-4 ring-blue-500/10 shadow-sm"
                                      : "bg-stone-200 text-stone-500"
                                  }`}
                                >
                                  {getStepStatus(trackedOrder.status, "confirmed") === "completed"
                                    ? "✓"
                                    : "2"}
                                </div>
                                <div>
                                  <h4 className="text-xs font-bold text-slate-900">
                                    {t("buyerDashboard.tracking.steps.confirmedTitle")}
                                  </h4>
                                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                                    {t("buyerDashboard.tracking.steps.confirmedDesc")}
                                  </p>
                                </div>
                              </div>

                              {/* Step 3: Shipped */}
                              <div className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2">
                                <div
                                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold transition ${
                                    getStepStatus(trackedOrder.status, "shipped") === "completed"
                                      ? "bg-emerald-600 text-white shadow-sm"
                                      : getStepStatus(trackedOrder.status, "shipped") === "current"
                                      ? "bg-purple-600 text-white ring-4 ring-purple-500/10 shadow-sm"
                                      : "bg-stone-200 text-stone-500"
                                  }`}
                                >
                                  {getStepStatus(trackedOrder.status, "shipped") === "completed"
                                    ? "✓"
                                    : "3"}
                                </div>
                                <div>
                                  <h4 className="text-xs font-bold text-slate-900">
                                    {t("buyerDashboard.tracking.steps.shippedTitle")}
                                  </h4>
                                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                                    {t("buyerDashboard.tracking.steps.shippedDesc")}
                                  </p>
                                </div>
                              </div>

                              {/* Step 4: Delivered */}
                              <div className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2">
                                <div
                                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold transition ${
                                    trackedOrder.status === "delivered"
                                      ? "bg-emerald-600 text-white ring-4 ring-emerald-500/10 shadow-sm"
                                      : "bg-stone-200 text-stone-500"
                                  }`}
                                >
                                  {trackedOrder.status === "delivered" ? "✓" : "4"}
                                </div>
                                <div>
                                  <h4 className="text-xs font-bold text-slate-900">
                                    {t("buyerDashboard.tracking.steps.deliveredTitle")}
                                  </h4>
                                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                                    {t("buyerDashboard.tracking.steps.deliveredDesc")}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Items & Farmer Context Box */}
                      <div className="rounded-xl bg-stone-50/80 p-4 border border-stone-200/60 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        {/* Farmer & Crop */}
                        <div>
                          <span className="font-bold uppercase tracking-wider text-[10px] text-slate-400">
                            {t("buyerDashboard.tracking.farmerInfo", "Fulfilling Farmer")}
                          </span>
                          <p className="font-bold text-slate-900 mt-1 flex items-center gap-1">
                            👨‍🌾 {trackedOrder.farmerName || trackedOrder.items?.[0]?.farmerName}
                          </p>
                          <p className="text-slate-500 text-[11px] mt-0.5">
                            📍{" "}
                            {trackedOrder.farmerDistrict ||
                              trackedOrder.items?.[0]?.farmerDistrict ||
                              "Bangladesh"}
                          </p>
                        </div>

                        {/* Delivery Destination */}
                        <div>
                          <span className="font-bold uppercase tracking-wider text-[10px] text-slate-400">
                            {t("buyerDashboard.tracking.deliveryInfo", "Destination")}
                          </span>
                          <p className="font-bold text-slate-900 mt-1 flex items-center gap-1">
                            <MapPinIcon className="w-3.5 h-3.5 text-stone-400" />
                            {trackedOrder.deliveryAddress}
                            {trackedOrder.district ? `, ${trackedOrder.district}` : ""}
                          </p>
                          <p className="text-slate-500 text-[11px] mt-0.5">
                            📞 {user?.phone || trackedOrder.buyerPhone || "Recipient contact"}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 4: ACCOUNT PROFILE
           ========================================================================= */}
        {activeTab === "profile" && (
          <div className="mx-auto max-w-2xl rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-center gap-4 border-b border-stone-100 pb-5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#EBE1D1] text-2xl font-black text-[#41644A] shadow-inner ring-2 ring-[#41644A]/10">
                {user?.profileImage ? (
                  <img
                    src={getImageUrl(user.profileImage)}
                    alt={user?.fullName || "Profile"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  user?.fullName ? user.fullName.charAt(0).toUpperCase() : "👤"
                )}
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {t("buyerDashboard.profile.heading")}
                </h2>
                <p className="text-xs text-slate-500">
                  {t("buyerDashboard.profile.subheading")}
                </p>
              </div>
            </div>

            <div className="mt-5 divide-y divide-stone-100 text-xs sm:text-sm">
              <div className="flex justify-between py-3">
                <span className="font-medium text-slate-500">
                  {t("buyerDashboard.profile.fullName")}
                </span>
                <span className="font-bold text-slate-900">{user?.fullName}</span>
              </div>
              <div className="flex justify-between py-3">
                <span className="font-medium text-slate-500">
                  {t("buyerDashboard.profile.email")}
                </span>
                <span className="font-bold text-slate-900">{user?.email}</span>
              </div>
              <div className="flex justify-between py-3">
                <span className="font-medium text-slate-500">
                  {t("buyerDashboard.profile.phone")}
                </span>
                <span className="font-bold text-slate-900">{user?.phone || "—"}</span>
              </div>
              <div className="flex justify-between py-3">
                <span className="font-medium text-slate-500">
                  {t("buyerDashboard.profile.district")}
                </span>
                <span className="font-bold text-slate-900">{user?.district || "Dhaka"}</span>
              </div>
              <div className="flex justify-between py-3">
                <span className="font-medium text-slate-500">
                  {t("buyerDashboard.profile.role")}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  <CheckBadgeIcon className="w-3.5 h-3.5" />
                  {t("buyerDashboard.profile.buyerRoleName")}
                </span>
              </div>
              <div className="flex justify-between py-3">
                <span className="font-medium text-slate-500">
                  {t("buyerDashboard.profile.memberSince")}
                </span>
                <span className="text-slate-700">
                  {formatDate ? formatDate(user?.createdAt) : user?.createdAt?.split(" ")[0]}
                </span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
