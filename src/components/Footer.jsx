import { Link } from "react-router-dom";

// AmarFoshol footer with quick navigation links and newsletter
export default function Footer() {
  return (
    <footer className="border-t border-green-100 bg-[#f5faef] text-[#172b24]">
      {/* Newsletter */}
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-gradient-to-r from-[#087f43] to-[#159447] px-7 py-9 text-white md:flex-row md:px-12 md:py-10">
          <div>
            <span className="text-sm font-semibold uppercase tracking-widest text-green-100">
              Stay Connected
            </span>
            <h2 className="mt-2 text-2xl font-bold md:text-3xl">
              Fresh Updates, Straight From Farms!
            </h2>
            <p className="mt-2 text-sm text-green-50 md:text-base">
              Get the latest products, offers and farming updates.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              alert("Thank you for subscribing to AmarFoshol updates!");
            }}
            className="flex w-full rounded-full bg-white p-1.5 shadow-lg md:w-auto"
          >
            <input
              type="email"
              placeholder="Enter your email"
              required
              className="w-full min-w-0 rounded-full px-4 py-2.5 text-sm text-gray-800 outline-none md:w-60"
            />
            <button
              type="submit"
              className="whitespace-nowrap rounded-full bg-[#087f43] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#066b37]"
            >
              Subscribe
            </button>
          </form>
        </div>
      </div>

      {/* Main Footer */}
      <div className="mx-auto max-w-7xl px-6 pb-10 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-12">

          {/* Brand */}
          <div>
            <Link to="/" className="inline-flex items-center gap-2">
              <span className="text-4xl">🌿</span>
              <span className="text-2xl font-extrabold tracking-tight">
                Amar<span className="text-[#45a82e]">Foshol</span>
              </span>
            </Link>

            <p className="mt-5 max-w-xs text-sm leading-7 text-gray-600">
              Connecting farmers directly with buyers for fair prices,
              fresh agricultural products, and a more transparent
              food supply chain.
            </p>

            <div className="mt-6 flex gap-3">
              {[
                { name: "Facebook", icon: "f", url: "https://facebook.com" },
                { name: "Instagram", icon: "◎", url: "https://instagram.com" },
                { name: "YouTube", icon: "▶", url: "https://youtube.com" },
              ].map((social) => (
                <a
                  key={social.name}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.name}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-green-100 bg-white font-bold text-[#087f43] transition hover:bg-[#087f43] hover:text-white"
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="mb-5 text-lg font-bold">Quick Links</h3>
            <ul className="space-y-3 text-sm text-gray-600">
              <li>
                <Link to="/" className="transition hover:text-green-700">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/marketplace" className="transition hover:text-green-700">
                  Marketplace
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="transition hover:text-green-700">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/#about" className="transition hover:text-green-700">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/#about" className="transition hover:text-green-700">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* For Users */}
          <div>
            <h3 className="mb-5 text-lg font-bold">For Our Community</h3>
            <ul className="space-y-3 text-sm text-gray-600">
              <li>
                <Link to="/marketplace" className="transition hover:text-green-700">
                  Browse Products
                </Link>
              </li>
              <li>
                <Link to="/register" className="transition hover:text-green-700">
                  Become a Farmer
                </Link>
              </li>
              <li>
                <Link to="/register" className="transition hover:text-green-700">
                  Create Buyer Account
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition hover:text-green-700">
                  Farmer Login
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition hover:text-green-700">
                  Buyer Login
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-5 text-lg font-bold">Get In Touch</h3>
            <ul className="space-y-4 text-sm text-gray-600">
              <li className="flex items-start gap-3">
                <span className="text-xl">📍</span>
                <span>
                  Bangladesh
                  <br />
                  <span className="text-gray-500">
                    Supporting local farmers nationwide
                  </span>
                </span>
              </li>
              <li className="flex items-center gap-3">
                <span className="text-xl">✉️</span>
                <a
                  href="mailto:support@amarfoshol.com"
                  className="break-all transition hover:text-green-700"
                >
                  support@amarfoshol.com
                </a>
              </li>
              <li className="flex items-center gap-3">
                <span className="text-xl">📞</span>
                <a href="tel:+8801000000000" className="transition hover:text-green-700">
                  +880 1000-000000
                </a>
              </li>
            </ul>

            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-green-100 bg-white px-3 py-2">
              <span className="h-2 w-2 rounded-full bg-green-500"></span>
              <span className="text-xs font-medium text-gray-600">
                Connecting Farms & Families
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-green-200 pt-6 text-sm text-gray-500 md:flex-row">
          <p className="text-center md:text-left">
            © {new Date().getFullYear()} AmarFoshol. All rights reserved.
          </p>

          <div className="flex flex-wrap justify-center gap-5">
            <Link to="/#about" className="transition hover:text-green-700">
              Privacy Policy
            </Link>
            <Link to="/#about" className="transition hover:text-green-700">
              Terms & Conditions
            </Link>
          </div>

          <p className="text-center">
            Made with <span className="text-red-500">♥</span> for Bangladesh
          </p>
        </div>
      </div>
    </footer>
  );
}
