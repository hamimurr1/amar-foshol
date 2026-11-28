import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";

// Complete Login page with real backend API authentication & role-based dashboard redirection
export default function Login() {
  const { t } = useLanguage();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // State for form input values
  const [emailOrPhone, setEmailOrPhone] = useState("");
  const [password, setPassword] = useState("");

  // State to toggle password visibility (Show / Hide)
  const [showPassword, setShowPassword] = useState(false);

  // State for "Remember Me" checkbox
  const [rememberMe, setRememberMe] = useState(false);

  // Loading and Error states
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Form submit handler with real API authentication
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    // 1. Check if email/phone is empty
    if (!emailOrPhone.trim()) {
      setErrorMessage(t("login.validation.emailOrPhoneRequired"));
      return;
    }

    // 2. Check if password is entered and has at least 6 characters
    if (!password) {
      setErrorMessage(t("login.validation.passwordRequired"));
      return;
    }
    if (password.length < 6) {
      setErrorMessage(t("login.validation.passwordLength"));
      return;
    }

    setLoading(true);

    try {
      const authenticatedUser = await login({
        emailOrPhone: emailOrPhone.trim(),
        password,
      });

      // Role-based or intended redirect (support both React Router state and query param redirect)
      const searchParams = new URLSearchParams(location.search);
      const redirectUrl = location.state?.from?.pathname || searchParams.get("redirect");

      if (redirectUrl) {
        navigate(redirectUrl, { replace: true });
      } else if (authenticatedUser?.role === "admin") {
        navigate("/admin/dashboard", { replace: true });
      } else if (authenticatedUser?.role === "farmer") {
        navigate("/farmer/dashboard", { replace: true });
      } else if (authenticatedUser?.role === "buyer") {
        navigate("/buyer/dashboard", { replace: true });
      } else {
        navigate("/marketplace", { replace: true });
      }
    } catch (err) {
      setErrorMessage(err.message || t("common.error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[80vh] bg-[#f8faf7] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2">
            <span className="text-4xl">🌿</span>
            <span className="text-2xl font-extrabold tracking-tight text-slate-900">
              {t("common.brandName")}
              <span className="text-green-600">{t("common.brandHighlight")}</span>
            </span>
          </Link>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {t("login.welcomeBack")}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {t("login.subheading")}
          </p>
        </div>

        {/* Card Container */}
        <div className="mt-8 rounded-3xl border border-gray-100 bg-white p-6 shadow-xl shadow-green-900/5 sm:p-8">
          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Error Alert */}
            {errorMessage && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
                ⚠️ {errorMessage}
              </div>
            )}

            {/* Email or Phone Input */}
            <div>
              <label
                htmlFor="emailOrPhone"
                className="block text-sm font-semibold text-slate-700"
              >
                {t("login.emailOrPhone")}
              </label>
              <input
                id="emailOrPhone"
                type="text"
                required
                value={emailOrPhone}
                onChange={(e) => setEmailOrPhone(e.target.value)}
                placeholder={t("login.emailOrPhonePlaceholder")}
                className="mt-1.5 w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
              />
            </div>

            {/* Password Input */}
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-sm font-semibold text-slate-700"
                >
                  {t("login.password")}
                </label>
                <button
                  type="button"
                  onClick={() => alert(t("login.forgotPasswordAlert"))}
                  className="text-xs font-semibold text-green-700 transition hover:text-green-800 hover:underline"
                >
                  {t("login.forgotPassword")}
                </button>
              </div>
              <div className="relative mt-1.5">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("login.passwordPlaceholder")}
                  className="w-full rounded-xl border border-gray-200 px-4 py-2.5 pr-20 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                >
                  {showPassword ? t("login.hidePassword") : t("login.showPassword")}
                </button>
              </div>
            </div>

            {/* Remember Me Option */}
            <div className="flex items-center">
              <input
                id="rememberMe"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
              />
              <label
                htmlFor="rememberMe"
                className="ml-2 block text-xs text-slate-600"
              >
                {t("login.rememberMe")}
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-700 py-3.5 font-bold text-white shadow-md shadow-green-700/20 transition hover:bg-green-800 disabled:opacity-60"
            >
              {loading && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              )}
              {loading ? t("login.signingInBtn") : t("login.signInBtn")}
            </button>
          </form>

          {/* Bottom link to Register */}
          <div className="mt-6 border-t border-gray-100 pt-5 text-center text-sm text-slate-600">
            {t("login.noAccount")}{" "}
            <Link
              to="/register"
              className="font-bold text-green-700 hover:text-green-800 hover:underline"
            >
              {t("login.registerHere")}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
