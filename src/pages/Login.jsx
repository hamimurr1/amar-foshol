import { useState } from "react";
import { Link } from "react-router-dom";

// Simple and beginner-friendly Login page for AmarFoshol
export default function Login() {
  // State for form input values
  const [emailOrPhone, setEmailOrPhone] = useState("");
  const [password, setPassword] = useState("");

  // State to toggle password visibility (Show / Hide)
  const [showPassword, setShowPassword] = useState(false);

  // State for "Remember Me" checkbox
  const [rememberMe, setRememberMe] = useState(false);

  // State for showing validation error messages
  const [errorMessage, setErrorMessage] = useState("");

  // State to show a frontend demonstration success message
  const [demoSuccess, setDemoSuccess] = useState(false);

  // Simple form submit handler with basic validation
  const handleSubmit = (e) => {
    e.preventDefault();

    // Reset previous error
    setErrorMessage("");

    // 1. Check if email/phone is empty
    if (!emailOrPhone.trim()) {
      setErrorMessage("Please enter your email or phone number.");
      return;
    }

    // 2. Check if password is entered and has at least 6 characters
    if (!password) {
      setErrorMessage("Please enter your password.");
      return;
    }
    if (password.length < 6) {
      setErrorMessage("Password must be at least 6 characters long.");
      return;
    }

    // Since there is no backend yet, show a demo success state
    setDemoSuccess(true);
  };

  return (
    <main className="min-h-[80vh] bg-[#f8faf7] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2">
            <span className="text-4xl">🌿</span>
            <span className="text-2xl font-extrabold tracking-tight text-slate-900">
              Amar<span className="text-green-600">Foshol</span>
            </span>
          </Link>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Welcome Back
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in to access your direct farmer-to-buyer portal
          </p>
        </div>

        {/* Card Container */}
        <div className="mt-8 rounded-3xl border border-gray-100 bg-white p-6 shadow-xl shadow-green-900/5 sm:p-8">
          {/* If login demo is successful, show confirmation box */}
          {demoSuccess ? (
            <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center">
              <span className="text-5xl">🌾</span>
              <h2 className="mt-3 text-xl font-bold text-green-900">
                Demo Login Successful!
              </h2>
              <p className="mt-2 text-sm text-green-800">
                Signed in as: <strong className="font-semibold">{emailOrPhone}</strong>
              </p>
              <div className="mt-4 rounded-xl bg-white p-3 text-xs text-slate-600 shadow-sm">
                ℹ️ <strong>Presentation Note:</strong> This is a frontend demonstration.
                Real database authentication with PHP & MySQL will be connected in the backend phase.
              </div>

              <div className="mt-6 flex flex-col gap-3">
                <Link
                  to="/marketplace"
                  className="rounded-xl bg-green-700 py-3 font-semibold text-white shadow-md transition hover:bg-green-800"
                >
                  Go to Marketplace →
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setDemoSuccess(false);
                    setPassword("");
                  }}
                  className="rounded-xl border border-gray-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Log out (Demo)
                </button>
              </div>
            </div>
          ) : (
            /* Login Form */
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Error Alert */}
              {errorMessage && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  ⚠️ {errorMessage}
                </div>
              )}

              {/* Email or Phone Input */}
              <div>
                <label
                  htmlFor="emailOrPhone"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Email or Phone Number
                </label>
                <input
                  id="emailOrPhone"
                  type="text"
                  value={emailOrPhone}
                  onChange={(e) => setEmailOrPhone(e.target.value)}
                  placeholder="e.g. farmer@amarfoshol.com or 01700000000"
                  className="mt-1.5 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />
              </div>

              {/* Password Input with Show/Hide Toggle */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter at least 6 characters"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 pr-20 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                  />
                  {/* Show / Hide toggle button */}
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                  >
                    {showPassword ? "Hide 🙈" : "Show 👁️"}
                  </button>
                </div>
              </div>

              {/* Remember Me Checkbox & Forgot Password Link */}
              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 cursor-pointer text-slate-600">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-green-700 focus:ring-green-500"
                  />
                  <span>Remember me</span>
                </label>

                <button
                  type="button"
                  onClick={() => alert("Password reset will be available when the backend is connected.")}
                  className="text-xs font-semibold text-green-700 hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="w-full rounded-xl bg-green-700 py-3.5 font-bold text-white shadow-md shadow-green-700/20 transition hover:bg-green-800"
              >
                Sign In →
              </button>
            </form>
          )}

          {/* Bottom link to Register */}
          <div className="mt-6 border-t border-gray-100 pt-5 text-center text-sm text-slate-600">
            Don't have an account yet?{" "}
            <Link
              to="/register"
              className="font-bold text-green-700 hover:text-green-800 hover:underline"
            >
              Register here
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
