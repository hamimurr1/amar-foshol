import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import AddProductModal from "../components/AddProductModal";
import {
  CurrencyIcon,
  CropIcon,
  PackageIcon,
  ClockIcon,
  CheckCircleIcon,
  AlertTriangleIcon,
  PlusIcon,
  SearchIcon,
  FilterIcon,
  PencilIcon,
  TrashIcon,
  PhoneIcon,
  MapPinIcon,
  UserIcon,
  TruckIcon,
  CheckIcon,
  XCircleIcon,
  ChevronRightIcon,
  ArrowRightIcon,
  CalendarIcon,
  TrendingUpIcon,
  RefreshIcon,
} from "../components/DashboardIcons";
import {
  fetchFarmerStats,
  fetchFarmerProducts,
  createFarmerProduct,
  updateFarmerProduct,
  deleteFarmerProduct,
  fetchFarmerOrders,
  updateFarmerOrderStatus,
  getImageUrl,
} from "../services/api";

export default function FarmerDashboard() {
  const { user } = useAuth();
  const { t, formatPrice, formatNumber, formatDate } = useLanguage();

  // Active tab: "overview" | "products" | "orders" | "sales"
  const [activeTab, setActiveTab] = useState("overview");

  // State for metrics & data
  const [stats, setStats] = useState({
    totalProducts: 0,
    availableProducts: 0,
    outOfStockProducts: 0,
    lowStockProducts: 0,
    totalOrders: 0,
    pendingOrders: 0,
    confirmedOrders: 0,
    shippedOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    totalSales: 0,
  });
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);

  // Filters & Search
  const [productSearch, setProductSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [orderStatusFilter, setOrderStatusFilter] = useState("All");
  const [productViewMode, setProductViewMode] = useState("cards"); // "cards" | "table"
  const [reloadIndex, setReloadIndex] = useState(0);

  // Loading & notification states
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successToast, setSuccessToast] = useState("");

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  // Load dashboard data
  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      try {
        const [statsData, productsData, ordersData] = await Promise.all([
          fetchFarmerStats(),
          fetchFarmerProducts({ search: productSearch }),
          fetchFarmerOrders({ status: orderStatusFilter }),
        ]);
        if (!isCancelled) {
          setStats(statsData);
          setProducts(productsData);
          setOrders(ordersData);
          setErrorMessage("");
          setLoading(false);
        }
      } catch (err) {
        if (!isCancelled) {
          console.error("Failed to load farmer dashboard data:", err);
          setErrorMessage(err.message || t("common.error"));
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      isCancelled = true;
    };
  }, [productSearch, orderStatusFilter, reloadIndex, t]);

  const refreshData = () => {
    setReloadIndex((prev) => prev + 1);
  };

  const showToast = (message) => {
    setSuccessToast(message);
    setTimeout(() => {
      setSuccessToast("");
    }, 3500);
  };

  // Add new product
  const handleCreateProduct = async (productData) => {
    await createFarmerProduct(productData);
    showToast(t("addProductModal.successTitle"));
    refreshData();
  };

  // Update existing product
  const handleUpdateProduct = async (productData) => {
    await updateFarmerProduct(productData);
    showToast(t("farmerDashboard.productUpdatedSuccess"));
    setEditingProduct(null);
    refreshData();
  };

  // Delete product
  const handleDeleteProduct = async (id, name) => {
    const confirmText = `${t("farmerDashboard.products.deleteConfirm")} (${name})`;
    if (!window.confirm(confirmText)) return;

    try {
      await deleteFarmerProduct(id);
      showToast(t("farmerDashboard.productDeletedSuccess"));
      refreshData();
    } catch (err) {
      alert(err.message || t("common.error"));
    }
  };

  // Quick toggle stock (mark 0 or restock 50)
  const handleToggleStock = async (product) => {
    const newStock = product.stockQuantity > 0 ? 0 : 50;
    try {
      await updateFarmerProduct({
        id: product.id,
        stockQuantity: newStock,
      });
      showToast(t("farmerDashboard.productUpdatedSuccess"));
      refreshData();
    } catch (err) {
      alert(err.message || t("common.error"));
    }
  };

  // Update order status for this farmer's item
  const handleStatusChange = async (itemIdOrOrderId, newStatus, orderId) => {
    setActionLoadingId(itemIdOrOrderId);
    try {
      await updateFarmerOrderStatus({
        itemId: itemIdOrOrderId,
        orderId: orderId || itemIdOrOrderId,
        status: newStatus,
      });
      showToast(t("farmerDashboard.orders.statusUpdatedSuccess"));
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
          icon: <CheckCircleIcon className="w-3.5 h-3.5" />,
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
          icon: <CheckIcon className="w-3.5 h-3.5" />,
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

  // Filter products by category & search
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat =
        selectedCategory === "All" ||
        p.category === selectedCategory ||
        p.categoryId === selectedCategory;
      const matchSearch =
        !productSearch ||
        String(p?.name || "").toLowerCase().includes(String(productSearch || "").toLowerCase()) ||
        String(p?.category || "").toLowerCase().includes(String(productSearch || "").toLowerCase());
      return matchCat && matchSearch;
    });
  }, [products, selectedCategory, productSearch]);

  // Derived delivered sales list for Sales History tab
  const deliveredOrders = useMemo(() => {
    return orders.filter((o) => o.status === "delivered");
  }, [orders]);

  // Distinct pending orders
  const pendingOrdersList = useMemo(() => {
    return orders.filter((o) => o.status === "pending");
  }, [orders]);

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
            {/* Farmer Profile Info */}
            <div className="flex items-center gap-4">
              <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#EBE1D1] text-2xl font-black text-[#41644A] shadow-inner ring-2 ring-[#41644A]/10">
                {user?.profileImage ? (
                  <img
                    src={getImageUrl(user.profileImage)}
                    alt={user?.fullName || "Farmer"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  user?.fullName ? user.fullName.charAt(0).toUpperCase() : "👨‍🌾"
                )}
                <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 ring-2 ring-white">
                  <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                </span>
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                    {user?.fullName || t("farmerDashboard.title")}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/80 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                    <CropIcon className="w-3 h-3 text-emerald-700" />
                    {t("farmerDashboard.verifiedFarmer", "Verified Farmer")}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <MapPinIcon className="w-3.5 h-3.5 text-stone-400" />
                    {user?.district || "Bangladesh"}
                  </span>
                  {user?.phone && (
                    <span className="flex items-center gap-1">
                      <PhoneIcon className="w-3.5 h-3.5 text-stone-400" />
                      {user.phone}
                    </span>
                  )}
                  <span className="text-stone-400 hidden sm:inline">•</span>
                  <span className="text-stone-500 font-medium">
                    {t("farmerDashboard.welcomeSubtitle")}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-center">
              <button
                type="button"
                onClick={() => {
                  setEditingProduct(null);
                  setIsAddModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#41644A] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#324f3a] hover:shadow active:scale-95 sm:text-sm"
              >
                <PlusIcon className="w-4 h-4" />
                <span>{t("farmerDashboard.addProductBtn")}</span>
              </button>

              <Link
                to="/marketplace"
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50/80 px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-stone-100 sm:text-sm"
              >
                <span>{t("farmerDashboard.viewMarketplace", "View Marketplace")}</span>
                <ArrowRightIcon className="w-3.5 h-3.5 text-slate-500" />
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
              <span>{t("farmerDashboard.tabs.overview")}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("products")}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                activeTab === "products"
                  ? "border-[#41644A] text-[#41644A]"
                  : "border-transparent text-slate-500 hover:border-stone-300 hover:text-slate-800"
              }`}
            >
              <CropIcon className="w-4 h-4" />
              <span>{t("farmerDashboard.tabs.products")}</span>
              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                {formatNumber(products.length)}
              </span>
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
              <PackageIcon className="w-4 h-4" />
              <span>{t("farmerDashboard.tabs.orders")}</span>
              {stats.pendingOrders > 0 && (
                <span className="rounded-full bg-[#E9762B] px-2 py-0.5 text-[11px] font-extrabold text-white animate-pulse">
                  {formatNumber(stats.pendingOrders)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("sales")}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                activeTab === "sales"
                  ? "border-[#41644A] text-[#41644A]"
                  : "border-transparent text-slate-500 hover:border-stone-300 hover:text-slate-800"
              }`}
            >
              <CurrencyIcon className="w-4 h-4" />
              <span>{t("farmerDashboard.tabs.sales", "Sales History")}</span>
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
            PROMINENT PENDING ORDERS BANNER (When action needed)
           ========================================================================= */}
        {stats.pendingOrders > 0 && activeTab !== "orders" && (
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50/60 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E9762B] text-white shadow-sm">
                <ClockIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {t("farmerDashboard.pendingAlertTitle")}
                </h2>
                <p className="text-xs text-slate-600">
                  {t("farmerDashboard.pendingAlertDesc", { count: formatNumber(stats.pendingOrders) })}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setOrderStatusFilter("pending");
                setActiveTab("orders");
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#E9762B] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#d4651e] transition self-start sm:self-auto"
            >
              <span>{t("farmerDashboard.filterPendingBtn")}</span>
              <ChevronRightIcon className="w-4 h-4" />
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
              {/* Card 1: Total Earnings */}
              <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm transition hover:shadow">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {t("farmerDashboard.stats.totalSales")}
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                    <CurrencyIcon className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-xl font-black text-slate-900 sm:text-2xl">
                  {loading ? (
                    <div className="h-7 w-20 bg-slate-100 rounded animate-pulse" />
                  ) : (
                    formatPrice(stats.totalSales)
                  )}
                </div>
                <p className="mt-1 text-[11px] font-medium text-emerald-700">
                  ✓ {formatNumber(stats.completedOrders)} {t("farmerDashboard.stats.deliveredRevenueDesc")}
                </p>
              </div>

              {/* Card 2: Total Products */}
              <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm transition hover:shadow">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {t("farmerDashboard.stats.totalProducts")}
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#41644A]/10 text-[#41644A]">
                    <CropIcon className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-xl font-black text-slate-900 sm:text-2xl">
                  {loading ? (
                    <div className="h-7 w-14 bg-slate-100 rounded animate-pulse" />
                  ) : (
                    formatNumber(stats.totalProducts)
                  )}
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {formatNumber(stats.availableProducts)} {t("farmerDashboard.products.available")}
                </p>
              </div>

              {/* Card 3: Pending Orders */}
              <div
                className={`rounded-2xl border p-4 shadow-sm transition hover:shadow ${
                  stats.pendingOrders > 0
                    ? "border-amber-300 bg-amber-50/40"
                    : "border-stone-200/80 bg-white"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {t("farmerDashboard.stats.pendingOrders")}
                  </span>
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                      stats.pendingOrders > 0
                        ? "bg-[#E9762B] text-white"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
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
                <p
                  className={`mt-1 text-[11px] font-bold ${
                    stats.pendingOrders > 0 ? "text-[#E9762B]" : "text-slate-400"
                  }`}
                >
                  {stats.pendingOrders > 0
                    ? t("farmerDashboard.stats.needsAction")
                    : t("farmerDashboard.statuses.pending")}
                </p>
              </div>

              {/* Card 4: Delivered Orders */}
              <div className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm transition hover:shadow">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {t("farmerDashboard.stats.completedOrders")}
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
                <p className="mt-1 text-[11px] text-slate-500">
                  {t("buyerDashboard.stats.deliveredDesc")}
                </p>
              </div>

              {/* Card 5: Low Stock Products */}
              <div className="col-span-2 sm:col-span-1 rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm transition hover:shadow">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {t("farmerDashboard.stats.lowStock")}
                  </span>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                    <AlertTriangleIcon className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2 text-xl font-black text-slate-900 sm:text-2xl">
                  {loading ? (
                    <div className="h-7 w-12 bg-slate-100 rounded animate-pulse" />
                  ) : (
                    formatNumber(stats.lowStockProducts || stats.outOfStockProducts)
                  )}
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {stats.outOfStockProducts > 0
                    ? `${formatNumber(stats.outOfStockProducts)} ${t("farmerDashboard.products.outOfStock")}`
                    : t("farmerDashboard.stats.healthyStock")}
                </p>
              </div>
            </div>

            {/* Quick Action Section: Pending Orders Needing Attention */}
            {pendingOrdersList.length > 0 && (
              <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-800 text-xs font-black">
                      !
                    </span>
                    <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                      {t("farmerDashboard.orders.pendingProminentTitle")}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderStatusFilter("pending");
                      setActiveTab("orders");
                    }}
                    className="text-xs font-bold text-[#41644A] hover:underline"
                  >
                    {t("marketplace.viewDetails")} ({formatNumber(pendingOrdersList.length)})
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {pendingOrdersList.slice(0, 3).map((order) => (
                    <div
                      key={order.itemId || order.id}
                      className="rounded-xl border border-amber-100 bg-amber-50/20 p-3.5 flex flex-col justify-between"
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={getImageUrl(order.productImage, "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80")}
                          alt={order.productName}
                          className="h-12 w-12 rounded-xl object-cover border border-stone-200"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-slate-900 text-sm truncate">
                            {order.productName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {order.buyerName} • 📞 {order.buyerPhone}
                          </p>
                          <p className="mt-1 text-xs font-extrabold text-[#41644A]">
                            {formatPrice(order.totalPrice)}{" "}
                            <span className="text-[11px] font-normal text-slate-500">
                              ({formatNumber(order.quantity)} {order.unit})
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-amber-100/60 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-400 font-mono">
                          {order.orderNumber || `#${order.orderId || order.id}`}
                        </span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            disabled={actionLoadingId === (order.itemId || order.id)}
                            onClick={() =>
                              handleStatusChange(
                                order.itemId || order.id,
                                "confirmed",
                                order.orderId
                              )
                            }
                            className="rounded-lg bg-[#41644A] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#34523b] transition disabled:opacity-50"
                          >
                            ✓ {t("farmerDashboard.actions.confirm")}
                          </button>
                          <button
                            type="button"
                            disabled={actionLoadingId === (order.itemId || order.id)}
                            onClick={() =>
                              handleStatusChange(
                                order.itemId || order.id,
                                "cancelled",
                                order.orderId
                              )
                            }
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition disabled:opacity-50"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Orders Overview */}
            <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                    {t("farmerDashboard.orders.heading")}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {t("farmerDashboard.orders.subheading")}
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
                        <div className="h-10 w-10 rounded-xl bg-stone-200" />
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
                <div className="py-10 text-center text-slate-400">
                  <PackageIcon className="mx-auto w-10 h-10 text-stone-300" />
                  <p className="mt-2 text-xs font-semibold text-slate-600">
                    {t("farmerDashboard.orders.emptyTitle")}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {t("farmerDashboard.orders.emptyDesc")}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-stone-100">
                  {orders.slice(0, 5).map((order) => {
                    const badge = getStatusBadge(order.status);
                    return (
                      <div
                        key={order.itemId || order.id}
                        className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={getImageUrl(order.productImage, "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80")}
                            alt={order.productName}
                            className="h-10 w-10 rounded-xl object-cover border border-stone-100 bg-stone-50"
                          />
                          <div>
                            <p className="font-bold text-slate-900 text-xs sm:text-sm">
                              {order.productName}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {order.buyerName} • 📍 {order.district || "Bangladesh"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-4 sm:justify-end">
                          <div className="text-right">
                            <p className="font-bold text-slate-900 text-xs sm:text-sm">
                              {formatPrice(order.totalPrice)}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {formatNumber(order.quantity)} {order.unit}
                            </p>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${badge.bg}`}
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
            TAB 2: MY PRODUCTS
           ========================================================================= */}
        {activeTab === "products" && (
          <div className="space-y-5">
            {/* Filter & Search Bar */}
            <div className="flex flex-col gap-3 rounded-2xl border border-stone-200/80 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
              {/* Search */}
              <div className="relative flex-1">
                <SearchIcon className="absolute left-3.5 top-3 w-4 h-4 text-stone-400" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder={t("farmerDashboard.products.searchPlaceholder")}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/50 py-2 pl-9 pr-4 text-xs text-slate-800 outline-none transition focus:border-[#41644A] focus:bg-white sm:text-sm"
                />
              </div>

              {/* Category Filter & Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm outline-none focus:border-[#41644A]"
                >
                  <option value="All">{t("farmerDashboard.products.allCategories")}</option>
                  <option value="Vegetables">{t("categories.Vegetables")}</option>
                  <option value="Fruits">{t("categories.Fruits")}</option>
                  <option value="Rice & Grains">{t("categories.Rice & Grains")}</option>
                  <option value="Oil">{t("categories.Oil")}</option>
                  <option value="Pulses">{t("categories.Pulses")}</option>
                  <option value="Spices">{t("categories.Spices")}</option>
                  <option value="Fish">{t("categories.Fish")}</option>
                  <option value="Meat & Poultry">{t("categories.Meat & Poultry")}</option>
                  <option value="Dairy & Eggs">{t("categories.Dairy & Eggs")}</option>
                </select>

                <div className="flex items-center rounded-xl border border-stone-200 bg-stone-50 p-1">
                  <button
                    type="button"
                    onClick={() => setProductViewMode("cards")}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      productViewMode === "cards"
                        ? "bg-white text-[#41644A] shadow-sm"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {t("farmerDashboard.cardView", "Cards")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setProductViewMode("table")}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      productViewMode === "table"
                        ? "bg-white text-[#41644A] shadow-sm"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {t("farmerDashboard.tableView", "Table")}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setIsAddModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#41644A] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#34523b] transition"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span>{t("farmerDashboard.products.addNewBtn")}</span>
                </button>
              </div>
            </div>

            {/* Products List Rendering */}
            {loading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="rounded-2xl border border-stone-200/80 bg-white p-3.5 animate-pulse"
                  >
                    <div className="aspect-[4/3] w-full rounded-xl bg-stone-200" />
                    <div className="mt-3 space-y-2">
                      <div className="h-4 w-3/4 bg-stone-200 rounded" />
                      <div className="h-4 w-1/3 bg-stone-200 rounded" />
                      <div className="h-8 w-full bg-stone-100 rounded-lg" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-stone-200/80 bg-white py-16 text-center text-slate-500 shadow-sm">
                <CropIcon className="mx-auto w-12 h-12 text-stone-300" />
                <h3 className="mt-3 text-base font-bold text-slate-800">
                  {t("farmerDashboard.products.emptyTitle")}
                </h3>
                <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                  {t("farmerDashboard.products.emptyDesc")}
                </p>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(true)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#41644A] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#34523b]"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span>{t("farmerDashboard.products.addNewBtn")}</span>
                </button>
              </div>
            ) : productViewMode === "cards" ? (
              /* Modern Responsive Product Card Grid */
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {filteredProducts.map((prod) => {
                  const isLowStock = prod.stockQuantity > 0 && prod.stockQuantity <= 10;
                  const isOutOfStock = prod.stockQuantity <= 0;

                  return (
                    <div
                      key={prod.id}
                      className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-stone-200/80 bg-white p-3.5 shadow-sm transition hover:shadow-md"
                    >
                      <div>
                        {/* Image & Stock Badge */}
                        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-stone-100">
                          <img
                            src={getImageUrl(prod.image, "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80")}
                            alt={prod.name}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                          <div className="absolute top-2 left-2">
                            <span className="rounded-lg bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                              {prod.categoryIcon} {t(`categories.${prod.category}`, prod.category)}
                            </span>
                          </div>
                          <div className="absolute top-2 right-2">
                            <span
                              className={`rounded-lg px-2 py-0.5 text-[10px] font-bold uppercase backdrop-blur-sm ${
                                isOutOfStock
                                  ? "bg-rose-500/90 text-white"
                                  : isLowStock
                                  ? "bg-amber-500/90 text-white"
                                  : "bg-emerald-600/90 text-white"
                              }`}
                            >
                              {isOutOfStock
                                ? t("farmerDashboard.products.outOfStock")
                                : isLowStock
                                ? t("farmerDashboard.products.lowStock", "Low Stock")
                                : t("farmerDashboard.products.available")}
                            </span>
                          </div>
                        </div>

                        {/* Product Title & Info */}
                        <div className="mt-3">
                          <h4 className="font-bold text-slate-900 text-sm truncate">
                            {prod.name}
                          </h4>
                          <div className="mt-1 flex items-baseline justify-between">
                            <p className="text-base font-black text-[#41644A]">
                              {formatPrice(prod.price)}
                              <span className="text-[11px] font-normal text-slate-400">
                                /{prod.unit}
                              </span>
                            </p>
                            {prod.marketPrice && (
                              <span className="text-[11px] text-slate-400 line-through">
                                {formatPrice(prod.marketPrice)}
                              </span>
                            )}
                          </div>

                          <div className="mt-2 flex items-center justify-between text-xs text-slate-500 bg-stone-50 rounded-lg p-2 border border-stone-100">
                            <span>{t("farmerDashboard.products.colStock")}:</span>
                            <span className="font-bold text-slate-800">
                              {formatNumber(prod.stockQuantity)} {prod.unit}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Card Actions */}
                      <div className="mt-3.5 pt-3 border-t border-stone-100 flex items-center justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleStock(prod)}
                          title={t("farmerDashboard.products.toggleStock")}
                          className={`flex-1 rounded-lg py-1.5 text-[11px] font-bold border transition ${
                            prod.isAvailable
                              ? "border-stone-200 bg-white text-slate-700 hover:bg-stone-50"
                              : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                          }`}
                        >
                          {prod.isAvailable
                            ? t("farmerDashboard.products.markOutOfStock")
                            : t("farmerDashboard.products.markAvailable")}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(prod);
                            setIsAddModalOpen(true);
                          }}
                          className="rounded-lg border border-stone-200 bg-white p-1.5 text-slate-600 hover:border-[#41644A] hover:text-[#41644A]"
                          title={t("farmerDashboard.products.edit")}
                        >
                          <PencilIcon className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(prod.id, prod.name)}
                          className="rounded-lg border border-rose-200 bg-rose-50/50 p-1.5 text-rose-600 hover:bg-rose-100"
                          title={t("farmerDashboard.products.delete")}
                        >
                          <TrashIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Compact Table View */
              <div className="overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700 sm:text-sm">
                    <thead className="border-b border-stone-100 bg-stone-50/75 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-3.5">{t("farmerDashboard.products.colCrop")}</th>
                        <th className="px-3 py-3.5">{t("farmerDashboard.products.colCategory")}</th>
                        <th className="px-3 py-3.5">{t("farmerDashboard.products.colPrice")}</th>
                        <th className="px-3 py-3.5">{t("farmerDashboard.products.colStock")}</th>
                        <th className="px-3 py-3.5">{t("farmerDashboard.products.colStatus")}</th>
                        <th className="px-5 py-3.5 text-right">{t("farmerDashboard.products.colActions")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {filteredProducts.map((prod) => (
                        <tr key={prod.id} className="transition hover:bg-stone-50/50">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={getImageUrl(prod.image, "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80")}
                                alt={prod.name}
                                className="h-10 w-10 rounded-xl object-cover border border-stone-100"
                              />
                              <div>
                                <p className="font-bold text-slate-900">{prod.name}</p>
                                <p className="text-[11px] text-slate-400">ID: #{prod.id}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3 font-medium text-slate-600">
                            {prod.categoryIcon} {t(`categories.${prod.category}`, prod.category)}
                          </td>
                          <td className="px-3 py-3">
                            <span className="font-black text-[#41644A]">{formatPrice(prod.price)}</span>
                            <span className="text-[11px] text-slate-400">/{prod.unit}</span>
                          </td>
                          <td className="px-3 py-3 font-bold text-slate-800">
                            {formatNumber(prod.stockQuantity)} {prod.unit}
                          </td>
                          <td className="px-3 py-3">
                            <button
                              type="button"
                              onClick={() => handleToggleStock(prod)}
                              title={t("farmerDashboard.products.toggleStock")}
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                                prod.isAvailable
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                  : "border-rose-200 bg-rose-50 text-rose-800"
                              }`}
                            >
                              {prod.isAvailable
                                ? `✓ ${t("farmerDashboard.products.available")}`
                                : `✕ ${t("farmerDashboard.products.outOfStock")}`}
                            </button>
                          </td>
                          <td className="px-5 py-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProduct(prod);
                                  setIsAddModalOpen(true);
                                }}
                                className="rounded-lg border border-stone-200 bg-white p-1.5 text-slate-600 hover:border-[#41644A] hover:text-[#41644A]"
                              >
                                <PencilIcon className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(prod.id, prod.name)}
                                className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                              >
                                <TrashIcon className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 3: RECEIVED ORDERS (CRITICAL FULFILLMENT MANAGEMENT)
           ========================================================================= */}
        {activeTab === "orders" && (
          <div className="space-y-5">
            {/* Filter pills */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-stone-200/80 bg-white p-3 shadow-sm">
              <span className="text-[11px] font-bold text-slate-500 uppercase mr-2 flex items-center gap-1">
                <FilterIcon className="w-3.5 h-3.5 text-stone-400" />
                {t("marketplace.filterLabel")}
              </span>
              {["All", "pending", "confirmed", "shipped", "delivered", "cancelled"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderStatusFilter(st)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                    orderStatusFilter === st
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
              <div className="space-y-3.5">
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
                      <div className="h-16 w-16 rounded-xl bg-stone-200" />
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
                <PackageIcon className="mx-auto w-12 h-12 text-stone-300" />
                <h3 className="mt-3 text-base font-bold text-slate-800">
                  {t("farmerDashboard.orders.emptyTitle")}
                </h3>
                <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                  {t("farmerDashboard.orders.emptyDesc")}
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {orders.map((order) => {
                  const badge = getStatusBadge(order.status);
                  const isPending = order.status === "pending";
                  const isConfirmed = order.status === "confirmed";
                  const isShipped = order.status === "shipped";
                  const isDelivered = order.status === "delivered";
                  const isCancelled = order.status === "cancelled";
                  const isActionLoading = actionLoadingId === (order.itemId || order.id);

                  return (
                    <div
                      key={order.itemId || order.id}
                      className={`rounded-2xl border bg-white p-5 shadow-sm transition hover:shadow-md ${
                        isPending
                          ? "border-amber-300 ring-1 ring-amber-400/20"
                          : "border-stone-200/80"
                      }`}
                    >
                      {/* Order Card Header */}
                      <div className="flex flex-col gap-2.5 border-b border-stone-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-xs font-black tracking-wide text-slate-900 bg-stone-100 px-2 py-0.5 rounded-md">
                            {order.orderNumber || `#${order.orderId || order.id}`}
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

                        {/* Order Total Price */}
                        <div className="flex items-center justify-between sm:justify-end gap-3">
                          <span className="text-xs text-slate-500 font-medium">
                            {t("cart.subtotal")}:
                          </span>
                          <span className="text-base font-black text-[#41644A]">
                            {formatPrice(order.totalPrice)}
                          </span>
                        </div>
                      </div>

                      {/* Order Content Grid: Product info on Left, Buyer info on Right */}
                      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
                        {/* Product Detail (7 cols) */}
                        <div className="md:col-span-7 flex items-center gap-3.5">
                          <img
                            src={getImageUrl(order.productImage, "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80")}
                            alt={order.productName}
                            className="h-16 w-16 shrink-0 rounded-xl object-cover border border-stone-200 bg-stone-50"
                          />
                          <div>
                            <h4 className="font-bold text-slate-900 text-sm sm:text-base">
                              {order.productName}
                            </h4>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {t("farmerDashboard.products.colPrice")}:{" "}
                              <strong className="text-slate-800">
                                {formatPrice(order.unitPrice)}
                              </strong>{" "}
                              /{order.unit}
                            </p>
                            <p className="text-xs font-semibold text-slate-700 mt-0.5">
                              {t("farmerDashboard.orders.colQuantity")}:{" "}
                              <span className="inline-block rounded bg-stone-100 px-1.5 py-0.5 font-bold text-slate-900">
                                {formatNumber(order.quantity)} {order.unit}
                              </span>
                            </p>
                          </div>
                        </div>

                        {/* Buyer & Delivery Info (5 cols) */}
                        <div className="md:col-span-5 rounded-xl bg-stone-50/80 p-3 text-xs text-slate-600 border border-stone-200/60">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900 flex items-center gap-1">
                              <UserIcon className="w-3.5 h-3.5 text-stone-500" />
                              {order.buyerName}
                            </span>
                            {order.buyerPhone && (
                              <a
                                href={`tel:${order.buyerPhone}`}
                                className="font-bold text-[#41644A] hover:underline flex items-center gap-1"
                              >
                                <PhoneIcon className="w-3 h-3" />
                                {order.buyerPhone}
                              </a>
                            )}
                          </div>
                          {order.deliveryAddress && (
                            <p className="mt-1.5 flex items-start gap-1 text-[11px] text-slate-500 leading-relaxed">
                              <MapPinIcon className="w-3.5 h-3.5 shrink-0 text-stone-400 mt-0.5" />
                              <span>
                                {order.deliveryAddress}
                                {order.district ? `, ${order.district}` : ""}
                              </span>
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Action Bar */}
                      <div className="mt-4 pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-400 font-medium">
                            {t("farmerDashboard.orders.colActions")}:
                          </span>

                          {/* Quick Action Buttons based on status */}
                          {isPending && (
                            <>
                              <button
                                type="button"
                                disabled={isActionLoading}
                                onClick={() =>
                                  handleStatusChange(
                                    order.itemId || order.id,
                                    "confirmed",
                                    order.orderId
                                  )
                                }
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#41644A] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[#34523b] transition disabled:opacity-50"
                              >
                                <CheckIcon className="w-3.5 h-3.5" />
                                <span>{t("farmerDashboard.actions.confirm")}</span>
                              </button>
                              <button
                                type="button"
                                disabled={isActionLoading}
                                onClick={() => {
                                  if (window.confirm("Are you sure you want to reject this order?")) {
                                    handleStatusChange(
                                      order.itemId || order.id,
                                      "cancelled",
                                      order.orderId
                                    );
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition disabled:opacity-50"
                              >
                                <XCircleIcon className="w-3.5 h-3.5" />
                                <span>{t("farmerDashboard.actions.reject")}</span>
                              </button>
                            </>
                          )}

                          {isConfirmed && (
                            <button
                              type="button"
                              disabled={isActionLoading}
                              onClick={() =>
                                handleStatusChange(
                                  order.itemId || order.id,
                                  "shipped",
                                  order.orderId
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl bg-purple-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-purple-800 transition disabled:opacity-50"
                            >
                              <TruckIcon className="w-3.5 h-3.5" />
                              <span>{t("farmerDashboard.actions.markShipped")}</span>
                            </button>
                          )}

                          {isShipped && (
                            <button
                              type="button"
                              disabled={isActionLoading}
                              onClick={() =>
                                handleStatusChange(
                                  order.itemId || order.id,
                                  "delivered",
                                  order.orderId
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800 transition disabled:opacity-50"
                            >
                              <CheckCircleIcon className="w-3.5 h-3.5" />
                              <span>{t("farmerDashboard.actions.markDelivered")}</span>
                            </button>
                          )}

                          {(isDelivered || isCancelled) && (
                            <span className="text-xs text-slate-500 font-medium italic">
                              {isDelivered ? "✓ Fulfillment completed" : "✕ Order cancelled"}
                            </span>
                          )}
                        </div>

                        {/* Alternative Status Select Dropdown */}
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-400 hidden sm:inline">
                            Status selector:
                          </span>
                          <select
                            value={order.status}
                            disabled={isActionLoading || isDelivered || isCancelled}
                            onChange={(e) =>
                              handleStatusChange(
                                order.itemId || order.id,
                                e.target.value,
                                order.orderId
                              )
                            }
                            className="rounded-xl border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-sm outline-none focus:border-[#41644A] disabled:opacity-50"
                          >
                            <option value="pending">{t("farmerDashboard.statuses.pending")}</option>
                            <option value="confirmed">{t("farmerDashboard.statuses.confirmed")}</option>
                            <option value="shipped">{t("farmerDashboard.statuses.shipped")}</option>
                            <option value="delivered">{t("farmerDashboard.statuses.delivered")}</option>
                            <option value="cancelled">{t("farmerDashboard.statuses.cancelled")}</option>
                          </select>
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
            TAB 4: SALES HISTORY
           ========================================================================= */}
        {activeTab === "sales" && (
          <div className="space-y-6">
            {/* Sales Summary Banner */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {t("farmerDashboard.sales.totalSettled")}
                </span>
                <p className="mt-2 text-2xl font-black text-slate-900">
                  {formatPrice(stats.totalSales)}
                </p>
                <p className="mt-1 text-xs text-emerald-700">
                  ✓ {t("farmerDashboard.stats.deliveredRevenueDesc")}
                </p>
              </div>

              <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {t("farmerDashboard.sales.deliveredCount")}
                </span>
                <p className="mt-2 text-2xl font-black text-slate-900">
                  {formatNumber(deliveredOrders.length)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {t("farmerDashboard.statuses.delivered")}
                </p>
              </div>

              <div className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Total Orders Handled
                </span>
                <p className="mt-2 text-2xl font-black text-slate-900">
                  {formatNumber(stats.totalOrders)}
                </p>
                <p className="mt-1 text-xs text-slate-500">All received orders</p>
              </div>
            </div>

            {/* Delivered Orders Table */}
            <div className="rounded-2xl border border-stone-200/80 bg-white shadow-sm overflow-hidden">
              <div className="p-4 border-b border-stone-100">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  {t("farmerDashboard.sales.heading")}
                </h3>
                <p className="text-xs text-slate-500">
                  {t("farmerDashboard.sales.subheading")}
                </p>
              </div>

              {deliveredOrders.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  <CurrencyIcon className="mx-auto w-10 h-10 text-stone-300" />
                  <p className="mt-2 text-xs font-semibold text-slate-600">
                    {t("farmerDashboard.sales.emptyTitle")}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {t("farmerDashboard.sales.emptyDesc")}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700 sm:text-sm">
                    <thead className="border-b border-stone-100 bg-stone-50/75 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-3.5">{t("farmerDashboard.orders.colOrderId")}</th>
                        <th className="px-4 py-3.5">{t("farmerDashboard.orders.colProduct")}</th>
                        <th className="px-4 py-3.5">{t("farmerDashboard.orders.colBuyer")}</th>
                        <th className="px-4 py-3.5">{t("farmerDashboard.orders.colQuantity")}</th>
                        <th className="px-5 py-3.5 text-right">{t("farmerDashboard.orders.colTotal")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {deliveredOrders.map((order) => (
                        <tr key={order.itemId || order.id} className="hover:bg-stone-50/50">
                          <td className="px-5 py-3 font-mono font-bold text-slate-800">
                            {order.orderNumber || `#${order.orderId || order.id}`}
                            <div className="text-[11px] font-sans font-normal text-slate-400">
                              {formatDate ? formatDate(order.createdAt) : order.createdAt}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={getImageUrl(order.productImage, "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80")}
                                alt={order.productName}
                                className="h-9 w-9 rounded-lg object-cover border border-stone-100"
                              />
                              <span className="font-bold text-slate-900">{order.productName}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-800">{order.buyerName}</p>
                            <p className="text-[11px] text-slate-400">{order.district}</p>
                          </td>
                          <td className="px-4 py-3 font-bold text-slate-700">
                            {formatNumber(order.quantity)} {order.unit}
                          </td>
                          <td className="px-5 py-3 text-right font-black text-emerald-800">
                            {formatPrice(order.totalPrice)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Add / Edit Product Modal */}
      <AddProductModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingProduct(null);
        }}
        editingProduct={editingProduct}
        onSaveProduct={editingProduct ? handleUpdateProduct : handleCreateProduct}
      />
    </div>
  );
}
