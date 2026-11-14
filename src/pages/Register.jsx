import { useState } from "react";
import { Link } from "react-router-dom";

// Simple and beginner-friendly Register page for AmarFoshol
export default function Register() {
  // Form input states
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Role selection state: either "farmer" or "buyer"
  const [role, setRole] = useState("farmer");

  // Show / Hide password toggle state
  const [showPassword, setShowPassword] = useState(false);

  // Validation error state
  const [errorMessage, setErrorMessage] = useState("");

  // Frontend demonstration success state
  const [demoSuccess, setDemoSuccess] = useState(false);

  // Form submit handler with basic validation
  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMessage("");

    // 1. Required fields validation
    if (!fullName.trim()) {
      setErrorMessage("Please enter your full name.");
      return;
    }
    if (!phone.trim()) {
      setErrorMessage("Please enter your phone number.");
      return;
    }
    if (!email.trim()) {
      setErrorMessage("Please enter your email address.");
      return;
    }

    // 2. Password length check
    if (!password) {
      setErrorMessage("Please enter a password.");
      return;
    }
    if (password.length < 6) {
      setErrorMessage("Password must be at least 6 characters long.");
      return;
    }

    // 3. Password matching check
    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match! Please check again.");
      return;
    }

    // Successful validation: display frontend demo confirmation
    setDemoSuccess(true);
  };

  return (
    <main className="min-h-[85vh] bg-[#f8faf7] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-lg">
        {/* Brand Header */}
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2">
            <span className="text-4xl">🌿</span>
            <span className="text-2xl font-extrabold tracking-tight text-slate-900">
              Amar<span className="text-green-600">Foshol</span>
            </span>
          </Link>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Create an Account
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Join Bangladesh's direct farmer-to-buyer agricultural network
          </p>
        </div>

        {/* Card Container */}
        <div className="mt-8 rounded-3xl border border-gray-100 bg-white p-6 shadow-xl shadow-green-900/5 sm:p-8">
          {/* If registration demo is successful, show confirmation box */}
          {demoSuccess ? (
            <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center">
              <span className="text-5xl">🎉</span>
              <h2 className="mt-3 text-xl font-bold text-green-900">
                Registration Successful!
              </h2>
              <p className="mt-2 text-sm text-green-800">
                Welcome, <strong className="font-semibold">{fullName}</strong>! You registered as a{" "}
                <span className="rounded-full bg-green-200 px-2 py-0.5 font-bold uppercase text-xs text-green-900">
                  {role}
                </span>
                .
              </p>
              <div className="mt-4 rounded-xl bg-white p-3 text-xs text-slate-600 shadow-sm">
                ℹ️ <strong>Presentation Note:</strong> This is a frontend demonstration.
                In the backend phase, user accounts will be saved into the MySQL database.
              </div>

              <div className="mt-6 flex flex-col gap-3">
                <Link
                  to="/login"
                  className="rounded-xl bg-green-700 py-3 font-semibold text-white shadow-md transition hover:bg-green-800"
                >
                  Proceed to Login →
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setDemoSuccess(false);
                    setPassword("");
                    setConfirmPassword("");
                  }}
                  className="rounded-xl border border-gray-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Create Another Account (Demo)
                </button>
              </div>
            </div>
          ) : (
            /* Registration Form */
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Error Alert */}
              {errorMessage && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  ⚠️ {errorMessage}
                </div>
              )}

              {/* Role Selection: Farmer or Buyer */}
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  I want to join as:
                </label>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  {/* Farmer Option */}
                  <button
                    type="button"
                    onClick={() => setRole("farmer")}
                    className={`flex flex-col items-center justify-center rounded-2xl border p-3 text-center transition-all ${
                      role === "farmer"
                        ? "border-green-600 bg-green-50 text-green-900 shadow-sm ring-2 ring-green-600/30"
                        : "border-gray-200 text-slate-600 hover:border-green-200 hover:bg-slate-50"
                    }`}
                  >
                    <span className="text-3xl">👨‍🌾</span>
                    <span className="mt-1 text-sm font-bold">Farmer</span>
                    <span className="text-xs text-slate-500">I want to sell crops</span>
                  </button>

                  {/* Buyer Option */}
                  <button
                    type="button"
                    onClick={() => setRole("buyer")}
                    className={`flex flex-col items-center justify-center rounded-2xl border p-3 text-center transition-all ${
                      role === "buyer"
                        ? "border-green-600 bg-green-50 text-green-900 shadow-sm ring-2 ring-green-600/30"
                        : "border-gray-200 text-slate-600 hover:border-green-200 hover:bg-slate-50"
                    }`}
                  >
                    <span className="text-3xl">🛒</span>
                    <span className="mt-1 text-sm font-bold">Buyer</span>
                    <span className="text-xs text-slate-500">I want to buy produce</span>
                  </button>
                </div>
              </div>

              {/* Full Name */}
              <div>
                <label
                  htmlFor="fullName"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Full Name
                </label>
                <input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Md. Rahim Uddin"
                  className="mt-1.5 w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />
              </div>

              {/* Phone Number */}
              <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Phone Number
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 01712345678"
                  className="mt-1.5 w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. rahim@example.com"
                  className="mt-1.5 w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="register-password"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-xl border border-gray-200 px-4 py-2.5 pr-20 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-type your password"
                  className="mt-1.5 w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-100"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="mt-2 w-full rounded-xl bg-green-700 py-3.5 font-bold text-white shadow-md shadow-green-700/20 transition hover:bg-green-800"
              >
                Complete Registration →
              </button>
            </form>
          )}

          {/* Bottom link to Login */}
          <div className="mt-6 border-t border-gray-100 pt-5 text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-bold text-green-700 hover:text-green-800 hover:underline"
            >
              Sign in here
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
