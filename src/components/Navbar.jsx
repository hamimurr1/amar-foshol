import { useState } from "react";
import { Link, useLocation } from "react-router-dom";

// Top navigation bar with active route highlighting and mobile drawer
export default function Navbar() {
  // State to open or close the mobile menu
  const [menuOpen, setMenuOpen] = useState(false);

  // useLocation lets us know which page URL is currently active
  const location = useLocation();
  const currentPath = location.pathname;

  return (
    <header className="relative z-50 border-b border-gray-100 bg-white shadow-sm">
      <nav className="mx-auto flex min-h-[70px] max-w-7xl items-center justify-between px-5 py-3 md:px-8">
        {/* Brand Logo */}
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <span className="text-3xl">🌿</span>
          <span className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Amar<span className="text-green-600">Foshol</span>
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
            Home
          </Link>

          <Link
            to="/marketplace"
            className={`rounded-lg border px-4 py-2 font-medium shadow-sm transition-all duration-300 ${
              currentPath === "/marketplace"
                ? "border-green-400 bg-green-50 font-bold text-green-800"
                : "border-green-200 text-slate-700 hover:border-green-400 hover:bg-green-50 hover:text-green-800 hover:shadow-md"
            }`}
          >
            Marketplace
          </Link>

          <Link
            to="/#how-it-works"
            className="rounded-lg border border-green-200 px-4 py-2 font-medium text-slate-700 shadow-sm transition-all duration-300 hover:border-green-400 hover:bg-green-50 hover:text-green-800 hover:shadow-md"
          >
            How It Works
          </Link>

          <Link
            to="/#about"
            className="rounded-lg border border-green-200 px-4 py-2 font-medium text-slate-700 shadow-sm transition-all duration-300 hover:border-green-400 hover:bg-green-50 hover:text-green-800 hover:shadow-md"
          >
            About
          </Link>
        </div>

        {/* Desktop Action Buttons */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            to="/marketplace"
            aria-label="Search products"
            className="rounded-full p-2 text-slate-700 shadow-sm transition-all duration-300 hover:bg-green-50 hover:text-green-700 hover:shadow-md"
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.8">
              <circle cx="11" cy="11" r="7" />
              <path d="m16 16 4 4" />
            </svg>
          </Link>

          {/* Login Button */}
          <Link
            to="/login"
            className={`rounded-xl border px-5 py-2.5 text-sm font-semibold shadow-sm transition-all duration-300 ${
              currentPath === "/login"
                ? "border-green-400 bg-green-50 text-green-800"
                : "border-gray-200 text-slate-700 hover:border-green-200 hover:bg-green-50 hover:text-green-700 hover:shadow-md"
            }`}
          >
            Login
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
            Get Started
          </Link>
        </div>

        {/* Mobile Hamburger Button */}
        <button
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
          className="rounded-lg border border-gray-200 p-2 text-slate-800 shadow-sm transition-all duration-300 hover:border-green-200 hover:bg-green-50 hover:text-green-700 hover:shadow-md md:hidden"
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
      </nav>

      {/* Mobile Drawer Menu */}
      {menuOpen && (
        <div className="absolute left-0 right-0 top-full border-t border-gray-100 bg-white p-5 shadow-lg md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            <Link
              to="/"
              onClick={() => setMenuOpen(false)}
              className={`rounded-lg px-4 py-3 font-medium transition-all duration-300 ${
                currentPath === "/"
                  ? "bg-green-100 font-bold text-green-800"
                  : "text-slate-700 hover:bg-green-50 hover:text-green-800"
              }`}
            >
              Home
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
              Marketplace
            </Link>

            <Link
              to="/#how-it-works"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-4 py-3 font-medium text-slate-700 transition-all duration-300 hover:bg-green-50 hover:text-green-800"
            >
              How It Works
            </Link>

            <Link
              to="/#about"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-4 py-3 font-medium text-slate-700 transition-all duration-300 hover:bg-green-50 hover:text-green-800"
            >
              About
            </Link>

            <Link
              to="/login"
              onClick={() => setMenuOpen(false)}
              className={`rounded-lg px-4 py-3 font-medium transition-all duration-300 ${
                currentPath === "/login"
                  ? "bg-green-100 font-bold text-green-800"
                  : "text-slate-700 hover:bg-green-50 hover:text-green-800"
              }`}
            >
              Login
            </Link>

            <Link
              to="/register"
              onClick={() => setMenuOpen(false)}
              className="mt-2 rounded-xl bg-green-700 px-4 py-3 text-center font-semibold text-white transition-all duration-300 hover:bg-green-800"
            >
              Get Started
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
