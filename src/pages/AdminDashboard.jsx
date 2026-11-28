import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import {
  fetchAdminStats,
  fetchAdminUsers,
  toggleUserVerification,
  fetchAdminProducts,
  fetchAdminOrders,
  getImageUrl,
} from "../services/api";

export default function AdminDashboard() {
  const { user } = useAuth();
  const { t, formatPrice, formatNumber, formatDate } = useLanguage();

  // Active tab: "overview" | "users" | "products" | "orders"
  const [activeTab, setActiveTab] = useState("overview");

  // State for metrics & data
  const [stats, setStats] = useState({
    users: { total: 0, farmers: 0, buyers: 0, admins: 0, verifiedFarmers: 0, unverifiedFarmers: 0 },
    products: { total: 0, inStock: 0, outOfStock: 0 },
    orders: { total: 0, pending: 0, confirmed: 0, shipped: 0, delivered: 0, cancelled: 0, totalRevenue: 0, avgOrderValue: 0 },
    logs: { total: 0, successful: 0, failed: 0 },
  });

  const [usersList, setUsersList] = useState([]);
  const [productsList, setProductsList] = useState([]);
  const [ordersList, setOrdersList] = useState([]);

  // Search & Filters
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("All");
  const [userVerifiedFilter, setUserVerifiedFilter] = useState("All");

  const [productSearch, setProductSearch] = useState("");
  const [productStockFilter, setProductStockFilter] = useState("All");

  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("All");

  // Loading & Feedback
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successToast, setSuccessToast] = useState("");
  const [reloadIndex, setReloadIndex] = useState(0);

  // Load Admin Data asynchronously without cascading renders
  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      try {
        if (activeTab === "overview") {
          const statsData = await fetchAdminStats();
          if (!isCancelled) {
            setStats(statsData);
            setLoading(false);
          }
        } else if (activeTab === "users") {
          const usersData = await fetchAdminUsers({
            search: userSearch,
            role: userRoleFilter,
            verified: userVerifiedFilter,
          });
          if (!isCancelled) {
            setUsersList(usersData);
            setLoading(false);
          }
        } else if (activeTab === "products") {
          const prodsData = await fetchAdminProducts({
            search: productSearch,
            stock: productStockFilter === "instock" ? "instock" : productStockFilter === "outofstock" ? "outofstock" : "",
          });
          if (!isCancelled) {
            setProductsList(prodsData);
            setLoading(false);
          }
        } else if (activeTab === "orders") {
          const ordsData = await fetchAdminOrders({
            search: orderSearch,
            status: orderStatusFilter,
          });
          if (!isCancelled) {
            setOrdersList(ordsData);
            setLoading(false);
          }
        }
      } catch (err) {
        if (!isCancelled) {
          console.error("Failed to load admin dashboard data:", err);
          setErrorMessage(err.message || t("common.error"));
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      isCancelled = true;
    };
  }, [
    activeTab,
    userSearch,
    userRoleFilter,
    userVerifiedFilter,
    productSearch,
    productStockFilter,
    orderSearch,
    orderStatusFilter,
    reloadIndex,
    t,
  ]);

  const refreshData = () => {
    setReloadIndex((prev) => prev + 1);
  };

  const showToast = (message) => {
    setSuccessToast(message);
    setTimeout(() => {
      setSuccessToast("");
    }, 3500);
  };

  // Toggle user verification
  const handleToggleVerification = async (targetUser) => {
    try {
      await toggleUserVerification({
        userId: targetUser.id,
        isVerified: !targetUser.isVerified,
      });
      showToast(t("adminDashboard.users.verificationUpdated"));
      refreshData();
    } catch (err) {
      alert(err.message || t("common.error"));
    }
  };

  // Status Badge Helper
  const getStatusBadge = (status) => {
    switch (status) {
      case "pending":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "confirmed":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "shipped":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "delivered":
        return "bg-green-100 text-green-800 border-green-200";
      case "cancelled":
        return "bg-rose-100 text-rose-800 border-rose-200";
      default:
        return "bg-slate-100 text-slate-800 border-slate-200";
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFCF7]">
      {/* Toast Notification */}
      {successToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-[#41644A] px-5 py-3 text-sm font-semibold text-white shadow-xl animate-fade-in">
          <span>✓</span>
          <span>{successToast}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-purple-100 text-3xl shadow-inner border border-purple-200">
                🛡️
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                    {t("adminDashboard.title")}
                  </h1>
                  <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-bold text-purple-800 uppercase tracking-wide">
                    {t("adminDashboard.portalBadge")}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  {user?.fullName} • {t("adminDashboard.subtitle")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link
                to="/marketplace"
                className="rounded-xl border border-gray-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                {t("marketplace.title")} →
              </Link>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="mt-8 flex gap-2 border-b border-gray-100 pb-px overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className={`flex items-center gap-2 rounded-t-xl px-5 py-3 text-sm font-bold transition-all whitespace-nowrap ${
                activeTab === "overview"
                  ? "border-b-2 border-purple-700 bg-purple-50/50 text-purple-900 font-extrabold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>📊</span>
              <span>{t("adminDashboard.tabs.overview")}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("users")}
              className={`flex items-center gap-2 rounded-t-xl px-5 py-3 text-sm font-bold transition-all whitespace-nowrap ${
                activeTab === "users"
                  ? "border-b-2 border-purple-700 bg-purple-50/50 text-purple-900 font-extrabold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>👥</span>
              <span>{t("adminDashboard.tabs.users")}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("products")}
              className={`flex items-center gap-2 rounded-t-xl px-5 py-3 text-sm font-bold transition-all whitespace-nowrap ${
                activeTab === "products"
                  ? "border-b-2 border-purple-700 bg-purple-50/50 text-purple-900 font-extrabold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>🌾</span>
              <span>{t("adminDashboard.tabs.products")}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("orders")}
              className={`flex items-center gap-2 rounded-t-xl px-5 py-3 text-sm font-bold transition-all whitespace-nowrap ${
                activeTab === "orders"
                  ? "border-b-2 border-purple-700 bg-purple-50/50 text-purple-900 font-extrabold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>📦</span>
              <span>{t("adminDashboard.tabs.orders")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {errorMessage && (
          <div className="mb-6 flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <div>⚠️ {errorMessage}</div>
            <button
              type="button"
              onClick={refreshData}
              className="rounded-lg bg-red-100 px-3 py-1 font-semibold text-red-800 hover:bg-red-200"
            >
              {t("common.retry")}
            </button>
          </div>
        )}

        {/* =========================================================================
            TAB 1: OVERVIEW & ANALYTICS
           ========================================================================= */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            {/* Top KPI Cards */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {/* Gross Platform Revenue */}
              <div className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {t("adminDashboard.stats.totalRevenue")}
                  </span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-xl text-emerald-700">
                    💰
                  </span>
                </div>
                <div className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                  {loading ? "..." : formatPrice(stats.orders.totalRevenue)}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {t("adminDashboard.stats.avgOrderValue")}: {formatPrice(stats.orders.avgOrderValue)}
                </p>
              </div>

              {/* Total Orders */}
              <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {t("adminDashboard.stats.totalOrders")}
                  </span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-xl text-blue-700">
                    📦
                  </span>
                </div>
                <div className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                  {loading ? "..." : formatNumber(stats.orders.total)}
                </div>
                <p className="mt-1 text-xs text-amber-700 font-semibold">
                  ⏳ {formatNumber(stats.orders.pending)} {t("adminDashboard.stats.pendingOrders")}
                </p>
              </div>

              {/* Total Registered Users */}
              <div className="rounded-3xl border border-purple-100 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {t("adminDashboard.stats.totalUsers")}
                  </span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-xl text-purple-700">
                    👥
                  </span>
                </div>
                <div className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                  {loading ? "..." : formatNumber(stats.users.total)}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  👨‍🌾 {formatNumber(stats.users.farmers)} {t("adminDashboard.stats.farmersCount")} • 🛒 {formatNumber(stats.users.buyers)} {t("adminDashboard.stats.buyersCount")}
                </p>
              </div>

              {/* Catalog Inventory */}
              <div className="rounded-3xl border border-green-100 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {t("adminDashboard.stats.totalProducts")}
                  </span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-xl text-green-700">
                    🌾
                  </span>
                </div>
                <div className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                  {loading ? "..." : formatNumber(stats.products.total)}
                </div>
                <p className="mt-1 text-xs text-emerald-700 font-semibold">
                  ✓ {formatNumber(stats.products.inStock)} {t("adminDashboard.stats.activeInventory")}
                </p>
              </div>
            </div>

            {/* Quick Summary Grid */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Farmer Verification Summary */}
              <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                <h3 className="text-base font-bold text-slate-900">
                  👨‍🌾 {t("adminDashboard.overview.farmerVerificationStatus")}
                </h3>
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between rounded-2xl bg-green-50/70 p-4">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">✅</span>
                      <div>
                        <p className="text-sm font-bold text-green-900">{t("adminDashboard.overview.verifiedFarmersTitle")}</p>
                        <p className="text-xs text-green-700">{t("adminDashboard.overview.verifiedFarmersDesc")}</p>
                      </div>
                    </div>
                    <span className="text-xl font-black text-green-900">
                      {formatNumber(stats.users.verifiedFarmers)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-2xl bg-amber-50/70 p-4">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">⏳</span>
                      <div>
                        <p className="text-sm font-bold text-amber-900">{t("adminDashboard.overview.unverifiedFarmersTitle")}</p>
                        <p className="text-xs text-amber-700">{t("adminDashboard.overview.unverifiedFarmersDesc")}</p>
                      </div>
                    </div>
                    <span className="text-xl font-black text-amber-900">
                      {formatNumber(stats.users.unverifiedFarmers)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Login Tracking & Security Audit */}
              <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm">
                <h3 className="text-base font-bold text-slate-900">
                  🔐 {t("adminDashboard.overview.loginTrackingTitle")}
                </h3>
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-4">
                    <span className="text-sm font-medium text-slate-600">{t("adminDashboard.overview.totalAttempts")}</span>
                    <span className="text-lg font-black text-slate-900">
                      {formatNumber(stats.logs.total)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-2xl bg-emerald-50/70 p-4">
                    <span className="text-sm font-semibold text-emerald-800">{t("adminDashboard.overview.successfulLogins")}</span>
                    <span className="text-lg font-black text-emerald-900">
                      {formatNumber(stats.logs.successful)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-2xl bg-rose-50/70 p-4">
                    <span className="text-sm font-semibold text-rose-800">{t("adminDashboard.overview.failedAttempts")}</span>
                    <span className="text-lg font-black text-rose-900">
                      {formatNumber(stats.logs.failed)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: USER MANAGEMENT
           ========================================================================= */}
        {activeTab === "users" && (
          <div className="space-y-6">
            {/* Search & Filter Header */}
            <div className="flex flex-col gap-4 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder={t("adminDashboard.users.searchPlaceholder")}
                  className="w-full rounded-xl border border-gray-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-purple-600 focus:bg-white"
                />
                <span className="absolute left-3.5 top-3 text-slate-400">🔍</span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="rounded-xl border border-gray-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-purple-600"
                >
                  <option value="All">{t("adminDashboard.users.allRoles")}</option>
                  <option value="farmer">{t("adminDashboard.users.roleFarmer")}</option>
                  <option value="buyer">{t("adminDashboard.users.roleBuyer")}</option>
                  <option value="admin">{t("adminDashboard.users.roleAdmin")}</option>
                </select>

                <select
                  value={userVerifiedFilter}
                  onChange={(e) => setUserVerifiedFilter(e.target.value)}
                  className="rounded-xl border border-gray-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-purple-600"
                >
                  <option value="All">{t("adminDashboard.users.allVerification")}</option>
                  <option value="1">{t("adminDashboard.users.verified")}</option>
                  <option value="0">{t("adminDashboard.users.unverified")}</option>
                </select>
              </div>
            </div>

            {/* Users Table */}
            <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
              {usersList.length === 0 ? (
                <div className="py-16 text-center text-slate-500">
                  <span className="text-5xl">👥</span>
                  <h3 className="mt-3 text-lg font-bold text-slate-800">
                    {t("adminDashboard.users.emptyUsers")}
                  </h3>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-700">
                    <thead className="border-b border-gray-100 bg-slate-50/75 text-xs font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-6 py-4">{t("adminDashboard.users.colUser")}</th>
                        <th className="px-4 py-4">{t("adminDashboard.users.colRole")}</th>
                        <th className="px-4 py-4">{t("adminDashboard.users.colDistrict")}</th>
                        <th className="px-4 py-4">{t("adminDashboard.users.colActivity")}</th>
                        <th className="px-4 py-4">{t("adminDashboard.users.colStatus")}</th>
                        <th className="px-6 py-4 text-right">{t("adminDashboard.users.colAction")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {usersList.map((u) => (
                        <tr key={u.id} className="transition hover:bg-slate-50/50">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              {u.profileImage ? (
                                <img
                                  src={getImageUrl(u.profileImage)}
                                  alt={u.fullName}
                                  className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-purple-600/20"
                                />
                              ) : (
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700">
                                  {u.fullName?.charAt(0).toUpperCase() || "👤"}
                                </div>
                              )}
                              <div>
                                <p className="font-bold text-slate-900">{u.fullName}</p>
                                <p className="text-xs text-slate-500">{u.email}</p>
                                <p className="text-xs text-slate-400">📞 {u.phone}</p>
                                <p className="text-[10px] text-slate-400 mt-0.5">
                                  📅 {formatDate(u.createdAt)}
                                  {u.lastLogin && (
                                    <span className="text-emerald-700 ml-1.5 font-medium">
                                      • Last: {formatDate(u.lastLogin)}
                                    </span>
                                  )}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase ${
                                u.role === "farmer"
                                  ? "bg-amber-100 text-amber-800 border-amber-200"
                                  : u.role === "admin"
                                  ? "bg-purple-100 text-purple-800 border-purple-200"
                                  : "bg-emerald-100 text-emerald-800 border-emerald-200"
                              }`}
                            >
                              {t(`navbar.role${u.role.charAt(0).toUpperCase() + u.role.slice(1)}`, u.role)}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-slate-600 font-medium">
                            {u.district || "—"}
                          </td>
                          <td className="px-4 py-4 text-xs text-slate-600">
                            {u.role === "farmer" && (
                              <span>🌾 {formatNumber(u.productCount)} {t("adminDashboard.users.productsCount")}</span>
                            )}
                            {u.role === "buyer" && (
                              <span>🛒 {formatNumber(u.orderCount)} {t("adminDashboard.users.ordersCount")}</span>
                            )}
                            {u.role === "admin" && <span>🛡️ {t("adminDashboard.overview.systemSuperuser")}</span>}
                          </td>
                          <td className="px-4 py-4">
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                                u.isVerified
                                  ? "bg-green-100 text-green-800 border-green-200"
                                  : "bg-slate-100 text-slate-600 border-slate-200"
                              }`}
                            >
                              {u.isVerified ? `✓ ${t("adminDashboard.users.verified")}` : t("adminDashboard.users.unverified")}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            {u.role !== "admin" && (
                              <button
                                type="button"
                                onClick={() => handleToggleVerification(u)}
                                className={`rounded-xl border px-3 py-1.5 text-xs font-bold shadow-sm transition ${
                                  u.isVerified
                                    ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                                    : "border-green-200 bg-green-50 text-green-800 hover:bg-green-100"
                                }`}
                              >
                                {u.isVerified
                                  ? t("adminDashboard.users.unverifyBtn")
                                  : t("adminDashboard.users.verifyBtn")}
                              </button>
                            )}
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

        {/* =========================================================================
            TAB 3: PRODUCT MONITORING
           ========================================================================= */}
        {activeTab === "products" && (
          <div className="space-y-6">
            {/* Search & Filter Header */}
            <div className="flex flex-col gap-4 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder={t("adminDashboard.products.searchPlaceholder")}
                  className="w-full rounded-xl border border-gray-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-purple-600 focus:bg-white"
                />
                <span className="absolute left-3.5 top-3 text-slate-400">🔍</span>
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={productStockFilter}
                  onChange={(e) => setProductStockFilter(e.target.value)}
                  className="rounded-xl border border-gray-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-purple-600"
                >
                  <option value="All">{t("adminDashboard.products.allStock")}</option>
                  <option value="instock">{t("adminDashboard.products.inStockOnly")}</option>
                  <option value="outofstock">{t("adminDashboard.products.outOfStockOnly")}</option>
                </select>
              </div>
            </div>

            {/* Products Table */}
            <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
              {productsList.length === 0 ? (
                <div className="py-16 text-center text-slate-500">
                  <span className="text-5xl">🌾</span>
                  <h3 className="mt-3 text-lg font-bold text-slate-800">
                    {t("adminDashboard.products.emptyProducts")}
                  </h3>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-700">
                    <thead className="border-b border-gray-100 bg-slate-50/75 text-xs font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-6 py-4">{t("adminDashboard.products.colProduct")}</th>
                        <th className="px-4 py-4">{t("adminDashboard.products.colFarmer")}</th>
                        <th className="px-4 py-4">{t("adminDashboard.products.colCategory")}</th>
                        <th className="px-4 py-4">{t("adminDashboard.products.colPrice")}</th>
                        <th className="px-4 py-4">{t("adminDashboard.products.colStock")}</th>
                        <th className="px-6 py-4 text-right">{t("adminDashboard.products.colStatus")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {productsList.map((p) => (
                        <tr key={p.id} className="transition hover:bg-slate-50/50">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={getImageUrl(p.image, "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80")}
                                alt={p.name}
                                className="h-12 w-12 rounded-xl object-cover shadow-sm"
                              />
                              <div>
                                <p className="font-bold text-slate-900">{p.name}</p>
                                <p className="text-xs text-slate-400">ID: #{p.id}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <p className="font-bold text-slate-900">👨‍🌾 {p.farmer.name}</p>
                            <p className="text-xs text-slate-500">📍 {p.farmer.district}</p>
                          </td>
                          <td className="px-4 py-4 font-medium text-slate-600">
                            {p.categoryIcon} {t(`categories.${p.category}`, p.category)}
                          </td>
                          <td className="px-4 py-4">
                            <span className="font-bold text-emerald-800">{formatPrice(p.price)}</span>
                            <span className="text-xs text-slate-400"> /{p.unit}</span>
                          </td>
                          <td className="px-4 py-4 font-bold text-slate-800">
                            {formatNumber(p.stockQuantity)} {p.unit}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <span
                              className={`rounded-full border px-2.5 py-1 text-xs font-bold ${
                                p.isAvailable
                                  ? "border-green-200 bg-green-50 text-green-800"
                                  : "border-red-200 bg-red-50 text-red-800"
                              }`}
                            >
                              {p.isAvailable
                                ? `✓ ${t("adminDashboard.products.inStock")}`
                                : `✕ ${t("adminDashboard.products.outOfStock")}`}
                            </span>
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

        {/* =========================================================================
            TAB 4: PLATFORM ORDERS
           ========================================================================= */}
        {activeTab === "orders" && (
          <div className="space-y-6">
            {/* Search & Filter Header */}
            <div className="flex flex-col gap-4 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder={t("adminDashboard.orders.searchPlaceholder")}
                  className="w-full rounded-xl border border-gray-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-purple-600 focus:bg-white"
                />
                <span className="absolute left-3.5 top-3 text-slate-400">🔍</span>
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="rounded-xl border border-gray-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-purple-600"
                >
                  <option value="All">{t("adminDashboard.orders.allStatuses")}</option>
                  <option value="pending">{t("farmerDashboard.statuses.pending")}</option>
                  <option value="confirmed">{t("farmerDashboard.statuses.confirmed")}</option>
                  <option value="shipped">{t("farmerDashboard.statuses.shipped")}</option>
                  <option value="delivered">{t("farmerDashboard.statuses.delivered")}</option>
                  <option value="cancelled">{t("farmerDashboard.statuses.cancelled")}</option>
                </select>
              </div>
            </div>

            {/* Orders Table */}
            <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
              {ordersList.length === 0 ? (
                <div className="py-16 text-center text-slate-500">
                  <span className="text-5xl">📦</span>
                  <h3 className="mt-3 text-lg font-bold text-slate-800">
                    {t("adminDashboard.orders.emptyOrders")}
                  </h3>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-700">
                    <thead className="border-b border-gray-100 bg-slate-50/75 text-xs font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-6 py-4">{t("adminDashboard.orders.colOrderId")}</th>
                        <th className="px-4 py-4">{t("adminDashboard.orders.colBuyer")}</th>
                        <th className="px-4 py-4">{t("adminDashboard.orders.colItems")}</th>
                        <th className="px-4 py-4">{t("adminDashboard.orders.colTotal")}</th>
                        <th className="px-4 py-4">{t("adminDashboard.orders.colPayment")}</th>
                        <th className="px-6 py-4 text-right">{t("adminDashboard.orders.colStatus")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {ordersList.map((ord) => (
                        <tr key={ord.id} className="transition hover:bg-slate-50/50">
                          <td className="px-6 py-4 font-mono font-bold text-slate-800">
                            {ord.orderNumber}
                            <div className="text-[11px] font-sans font-normal text-slate-400">
                              {formatDate ? formatDate(ord.createdAt) : ord.createdAt?.split(" ")[0]}
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <p className="font-bold text-slate-900">{ord.buyer.name}</p>
                            <p className="text-xs text-slate-500">📞 {ord.buyer.phone}</p>
                            <p className="text-xs text-slate-400">📍 {ord.buyer.district}</p>
                          </td>
                          <td className="px-4 py-4 text-xs">
                            <div className="space-y-1">
                              {ord.items.map((it) => (
                                <div key={it.id} className="flex items-center gap-2">
                                  <span className="font-semibold text-slate-800">{it.productName}</span>
                                  <span className="text-slate-500">
                                    ({formatNumber(it.quantity)} {it.unit})
                                  </span>
                                  <span className="text-slate-400">→ {it.farmer.name}</span>
                                </div>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-4 font-extrabold text-emerald-800">
                            {formatPrice(ord.totalPrice)}
                          </td>
                          <td className="px-4 py-4">
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                                ord.paymentStatus === "paid" || ord.paymentStatus === "completed"
                                  ? "bg-green-100 text-green-800 border-green-200"
                                  : "bg-slate-100 text-slate-700 border-slate-200"
                              }`}
                            >
                              {ord.paymentStatus === "paid" || ord.paymentStatus === "completed"
                                ? t("adminDashboard.orders.paymentPaid")
                                : t("adminDashboard.orders.paymentPending")}
                            </span>
                            <div className="text-[11px] text-slate-400 uppercase font-semibold mt-0.5">
                              {ord.paymentMethod}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <span
                              className={`rounded-full border px-2.5 py-1 text-xs font-bold uppercase ${getStatusBadge(
                                ord.status
                              )}`}
                            >
                              {t(`farmerDashboard.statuses.${ord.status}`, ord.status)}
                            </span>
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
    </div>
  );
}
