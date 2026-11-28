import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { getImageUrl } from "../services/api";

// Top navigation bar with active route highlighting, language switcher, role-based controls, and mobile drawer
export default function Navbar() {
  // State to open or close the mobile menu
  const [menuOpen, setMenuOpen] = useState(false);

  // useLocation lets us know which page URL is currently active
  const location = useLocation();
  const currentPath = location.pathname;

  // Language context
  const { language, setLanguage, t } = useLanguage();

  // Authentication context
  const { user, isAuthenticated, logout } = useAuth();

  // Cart context
  const { totalItemCount } = useCart();

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
  };

  // User role label & styling
  const roleLabel =
    user?.role === "farmer"
      ? t("navbar.roleFarmer")
      : user?.role === "admin"
      ? t("navbar.roleAdmin")
      : t("navbar.roleBuyer");

  const roleBadgeStyle =
    user?.role === "farmer"
      ? "bg-amber-100 text-amber-800 border-amber-200"
      : user?.role === "admin"
      ? "bg-purple-100 text-purple-800 border-purple-200"
      : "bg-emerald-100 text-emerald-800 border-emerald-200";

  const roleEmoji =
    user?.role === "farmer" ? "👨‍🌾" : user?.role === "admin" ? "🛡️" : "🛒";

  const userName = user?.fullName || user?.full_name || "User";

  return (
    <header className="relative z-50 border-b border-gray-100 bg-white shadow-sm">
      <nav className="mx-auto flex min-h-[70px] max-w-7xl items-center justify-between px-5 py-3 md:px-8">
        {/* Brand Logo */}
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <span className="text-3xl">🌿</span>
          <span className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {t("common.brandName")}
            <span className="text-green-600">{t("common.brandHighlight")}</span>
          </span>
        </Link>

        {/* Desktop Navigation Links */}
        <div className="hidden items-center gap-2 md:flex">
          <Link
            to="/"
            className={`rounded-lg border px-4 py-2 font-medium shadow-sm transition-all duration-300 ${
              currentPath === "/"
                ? "border-green-400 bg-green-50 font-bold text-green-800"
                : "border-green-200 text-slate-700 hover:border-green-400 hover:bg-green-50 hover:text-green-800 hover:shadow-md"
            }`}
          >
            {t("navbar.home")}
          </Link>

          <Link
            to="/marketplace"
            className={`rounded-lg border px-4 py-2 font-medium shadow-sm transition-all duration-300 ${
              currentPath === "/marketplace"
                ? "border-green-400 bg-green-50 font-bold text-green-800"
                : "border-green-200 text-slate-700 hover:border-green-400 hover:bg-green-50 hover:text-green-800 hover:shadow-md"
            }`}
          >
            {t("navbar.marketplace")}
          </Link>

          {/* Role-Specific Navigation Links */}
          {isAuthenticated && user?.role === "admin" && (
            <Link
              to="/admin/dashboard"
              className={`rounded-lg border px-4 py-2 font-medium shadow-sm transition-all duration-300 ${
                currentPath === "/admin/dashboard"
                  ? "border-purple-400 bg-purple-50 font-bold text-purple-900"
                  : "border-purple-200 text-slate-700 hover:border-purple-400 hover:bg-purple-50 hover:text-purple-900 hover:shadow-md"
              }`}
            >
              🛡️ {t("navbar.adminDashboard") || "Admin"}
            </Link>
          )}

          {isAuthenticated && user?.role === "farmer" && (
            <Link
              to="/farmer/dashboard"
              className={`rounded-lg border px-4 py-2 font-medium shadow-sm transition-all duration-300 ${
                currentPath === "/farmer/dashboard"
                  ? "border-amber-400 bg-amber-50 font-bold text-amber-900"
                  : "border-amber-200 text-slate-700 hover:border-amber-400 hover:bg-amber-50 hover:text-amber-900 hover:shadow-md"
              }`}
            >
              👨‍🌾 {t("navbar.farmerDashboard")}
            </Link>
          )}

          {isAuthenticated && user?.role === "buyer" && (
            <Link
              to="/buyer/dashboard"
              className={`rounded-lg border px-4 py-2 font-medium shadow-sm transition-all duration-300 ${
                currentPath === "/buyer/dashboard"
                  ? "border-emerald-400 bg-emerald-50 font-bold text-emerald-900"
                  : "border-emerald-200 text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900 hover:shadow-md"
              }`}
            >
              🛒 {t("navbar.buyerDashboard")}
            </Link>
          )}

          <Link
            to="/#how-it-works"
            className="rounded-lg border border-green-200 px-4 py-2 font-medium text-slate-700 shadow-sm transition-all duration-300 hover:border-green-400 hover:bg-green-50 hover:text-green-800 hover:shadow-md"
          >
            {t("navbar.howItWorks")}
          </Link>

          <Link
            to="/#about"
            className="rounded-lg border border-green-200 px-4 py-2 font-medium text-slate-700 shadow-sm transition-all duration-300 hover:border-green-400 hover:bg-green-50 hover:text-green-800 hover:shadow-md"
          >
            {t("navbar.about")}
          </Link>
        </div>

        {/* Desktop Action Buttons & Language Switcher */}
        <div className="hidden items-center gap-3 md:flex">
          {/* Language Switcher Segmented Control */}
          <div
            className="flex items-center rounded-xl border border-gray-200 bg-slate-50 p-1 text-xs font-semibold shadow-inner"
            role="group"
            aria-label={t("navbar.language")}
          >
            <button
              type="button"
              onClick={() => setLanguage("bn")}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-all duration-200 ${
                language === "bn"
                  ? "bg-[#41644A] text-white shadow-sm font-bold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
              title="বাংলায় পরিবর্তন করুন"
            >
              <span>🇧🇩</span>
              <span>বাংলা</span>
            </button>
            <button
              type="button"
              onClick={() => setLanguage("en")}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-all duration-200 ${
                language === "en"
                  ? "bg-[#41644A] text-white shadow-sm font-bold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
              title="Switch to English"
            >
              <span>🇬🇧</span>
              <span>English</span>
            </button>
          </div>

          <Link
            to="/marketplace"
            aria-label={t("navbar.searchProductsAria")}
            className="rounded-full p-2 text-slate-700 shadow-sm transition-all duration-300 hover:bg-green-50 hover:text-green-700 hover:shadow-md"
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.8">
              <circle cx="11" cy="11" r="7" />
              <path d="m16 16 4 4" />
            </svg>
          </Link>

          {/* Shopping Cart Link with item badge */}
          <Link
            to="/cart"
            aria-label={t("navbar.cart") || "Shopping Cart"}
            className={`relative rounded-xl border p-2 transition-all duration-300 ${
              currentPath === "/cart"
                ? "border-green-500 bg-green-50 text-green-800"
                : "border-gray-200 text-slate-700 hover:border-green-300 hover:bg-green-50 hover:text-green-700"
            }`}
          >
            <span className="text-lg">🛒</span>
            {totalItemCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-600 px-1 text-[11px] font-black text-white shadow-sm ring-2 ring-white animate-pulse">
                {totalItemCount > 99 ? "99+" : totalItemCount}
              </span>
            )}
          </Link>

          {/* Conditional Auth Controls */}
          {isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              {/* User Identity Chip with link to dashboard */}
              <Link
                to={user?.role === "farmer" ? "/farmer/dashboard" : user?.role === "buyer" ? "/buyer/dashboard" : "/marketplace"}
                className="flex items-center gap-2 rounded-xl border border-gray-200 bg-slate-50 px-3 py-1.5 shadow-sm transition hover:border-green-300 hover:bg-green-50/50"
              >
                {user?.profileImage ? (
                  <img
                    src={getImageUrl(user.profileImage)}
                    alt={userName}
                    className="h-7 w-7 rounded-full object-cover ring-1 ring-green-600/30"
                  />
                ) : (
                  <span className="text-lg">{roleEmoji}</span>
                )}
                <div className="flex flex-col text-left">
                  <span className="max-w-[130px] truncate text-xs font-bold text-slate-800">
                    {userName}
                  </span>
                  <span
                    className={`inline-block w-fit rounded-full border px-1.5 py-0.2 text-[10px] font-semibold uppercase ${roleBadgeStyle}`}
                  >
                    {roleLabel}
                  </span>
                </div>
              </Link>

              {/* Logout Button */}
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-xl border border-red-200 bg-red-50/50 px-3.5 py-2 text-xs font-semibold text-red-700 shadow-sm transition-all duration-200 hover:bg-red-100 hover:text-red-800"
              >
                {t("common.logout")}
              </button>
            </div>
          ) : (
            <>
              {/* Login Button */}
              <Link
                to="/login"
                className={`rounded-xl border px-5 py-2.5 text-sm font-semibold shadow-sm transition-all duration-300 ${
                  currentPath === "/login"
                    ? "border-green-400 bg-green-50 text-green-800"
                    : "border-gray-200 text-slate-700 hover:border-green-200 hover:bg-green-50 hover:text-green-700 hover:shadow-md"
                }`}
              >
                {t("navbar.login")}
              </Link>

              {/* Register / Get Started Button */}
              <Link
                to="/register"
                className={`rounded-xl px-5 py-2.5 text-sm font-semibold shadow-md transition-all duration-300 ${
                  currentPath === "/register"
                    ? "bg-green-900 text-white shadow-lg"
                    : "bg-green-700 text-white shadow-green-700/15 hover:-translate-y-0.5 hover:bg-green-800 hover:shadow-lg hover:shadow-green-700/20"
                }`}
              >
                {t("navbar.getStarted")}
              </Link>
            </>
          )}
        </div>

        {/* Mobile Right Controls: Language Switcher & Hamburger Button */}
        <div className="flex items-center gap-2 md:hidden">
          {/* Mobile Language Switcher */}
          <div
            className="flex items-center rounded-lg border border-gray-200 bg-slate-50 p-0.5 text-[11px] font-semibold"
            role="group"
            aria-label={t("navbar.language")}
          >
            <button
              type="button"
              onClick={() => setLanguage("bn")}
              className={`rounded-md px-2 py-1 transition-all ${
                language === "bn"
                  ? "bg-[#41644A] text-white font-bold"
                  : "text-slate-600"
              }`}
            >
              🇧🇩 বাং
            </button>
            <button
              type="button"
              onClick={() => setLanguage("en")}
              className={`rounded-md px-2 py-1 transition-all ${
                language === "en"
                  ? "bg-[#41644A] text-white font-bold"
                  : "text-slate-600"
              }`}
            >
              🇬🇧 EN
            </button>
          </div>

          {/* Mobile Cart Icon */}
          <Link
            to="/cart"
            aria-label={t("navbar.cart") || "Cart"}
            className="relative rounded-lg border border-gray-200 p-2 text-slate-800 shadow-sm transition hover:bg-green-50"
          >
            <span className="text-base">🛒</span>
            {totalItemCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-emerald-600 px-0.5 text-[9px] font-black text-white">
                {totalItemCount > 99 ? "99+" : totalItemCount}
              </span>
            )}
          </Link>

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            aria-label={t("navbar.toggleMenuAria")}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded-lg border border-gray-200 p-2 text-slate-800 shadow-sm transition-all duration-300 hover:border-green-200 hover:bg-green-50 hover:text-green-700 hover:shadow-md"
          >
            {menuOpen ? (
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer Menu */}
      {menuOpen && (
        <div className="absolute left-0 right-0 top-full border-t border-gray-100 bg-white p-5 shadow-lg md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {/* If logged in, show user info header inside mobile menu */}
            {isAuthenticated && user && (
              <div className="mb-3 flex items-center justify-between rounded-xl border border-gray-100 bg-slate-50 p-3">
                <div className="flex items-center gap-2.5">
                  {user?.profileImage ? (
                    <img
                      src={getImageUrl(user.profileImage)}
                      alt={userName}
                      className="h-10 w-10 rounded-full object-cover ring-2 ring-green-600/30"
                    />
                  ) : (
                    <span className="text-2xl">{roleEmoji}</span>
                  )}
                  <div>
                    <div className="font-bold text-slate-900">{userName}</div>
                    <div className="text-xs text-slate-500">{user.email}</div>
                  </div>
                </div>
                <span
                  className={`rounded-full border px-2 py-0.5 text-xs font-semibold uppercase ${roleBadgeStyle}`}
                >
                  {roleLabel}
                </span>
              </div>
            )}

            <Link
              to="/"
              onClick={() => setMenuOpen(false)}
              className={`rounded-lg px-4 py-3 font-medium transition-all duration-300 ${
                currentPath === "/"
                  ? "bg-green-100 font-bold text-green-800"
                  : "text-slate-700 hover:bg-green-50 hover:text-green-800"
              }`}
            >
              {t("navbar.home")}
            </Link>

            <Link
              to="/marketplace"
              onClick={() => setMenuOpen(false)}
              className={`rounded-lg px-4 py-3 font-medium transition-all duration-300 ${
                currentPath === "/marketplace"
                  ? "bg-green-100 font-bold text-green-800"
                  : "text-slate-700 hover:bg-green-50 hover:text-green-800"
              }`}
            >
              {t("navbar.marketplace")}
            </Link>

            <Link
              to="/cart"
              onClick={() => setMenuOpen(false)}
              className={`flex items-center justify-between rounded-lg px-4 py-3 font-medium transition-all duration-300 ${
                currentPath === "/cart"
                  ? "bg-green-100 font-bold text-green-800"
                  : "text-slate-700 hover:bg-green-50 hover:text-green-800"
              }`}
            >
              <span>🛒 {t("navbar.cart") || "Cart"}</span>
              {totalItemCount > 0 && (
                <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-bold text-white">
                  {totalItemCount}
                </span>
              )}
            </Link>

            {/* Mobile Role Dashboard Links */}
            {isAuthenticated && user?.role === "admin" && (
              <Link
                to="/admin/dashboard"
                onClick={() => setMenuOpen(false)}
                className={`rounded-lg px-4 py-3 font-medium transition-all duration-300 ${
                  currentPath === "/admin/dashboard"
                    ? "bg-purple-100 font-bold text-purple-900"
                    : "text-slate-700 hover:bg-purple-50 hover:text-purple-900"
                }`}
              >
                🛡️ {t("navbar.adminDashboard") || "Admin"}
              </Link>
            )}

            {isAuthenticated && user?.role === "farmer" && (
              <Link
                to="/farmer/dashboard"
                onClick={() => setMenuOpen(false)}
                className={`rounded-lg px-4 py-3 font-medium transition-all duration-300 ${
                  currentPath === "/farmer/dashboard"
                    ? "bg-amber-100 font-bold text-amber-900"
                    : "text-slate-700 hover:bg-amber-50 hover:text-amber-900"
                }`}
              >
                👨‍🌾 {t("navbar.farmerDashboard")}
              </Link>
            )}

            {isAuthenticated && user?.role === "buyer" && (
              <Link
                to="/buyer/dashboard"
                onClick={() => setMenuOpen(false)}
                className={`rounded-lg px-4 py-3 font-medium transition-all duration-300 ${
                  currentPath === "/buyer/dashboard"
                    ? "bg-emerald-100 font-bold text-emerald-900"
                    : "text-slate-700 hover:bg-emerald-50 hover:text-emerald-900"
                }`}
              >
                🛒 {t("navbar.buyerDashboard")}
              </Link>
            )}

            <Link
              to="/#how-it-works"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-4 py-3 font-medium text-slate-700 transition-all duration-300 hover:bg-green-50 hover:text-green-800"
            >
              {t("navbar.howItWorks")}
            </Link>

            <Link
              to="/#about"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-4 py-3 font-medium text-slate-700 transition-all duration-300 hover:bg-green-50 hover:text-green-800"
            >
              {t("navbar.about")}
            </Link>

            {isAuthenticated ? (
              <button
                type="button"
                onClick={handleLogout}
                className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center font-semibold text-red-700 transition-all duration-300 hover:bg-red-100"
              >
                {t("common.logout")}
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className={`rounded-lg px-4 py-3 font-medium transition-all duration-300 ${
                    currentPath === "/login"
                      ? "bg-green-100 font-bold text-green-800"
                      : "text-slate-700 hover:bg-green-50 hover:text-green-800"
                  }`}
                >
                  {t("navbar.login")}
                </Link>

                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="mt-2 rounded-xl bg-green-700 px-4 py-3 text-center font-semibold text-white transition-all duration-300 hover:bg-green-800"
                >
                  {t("navbar.getStarted")}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
