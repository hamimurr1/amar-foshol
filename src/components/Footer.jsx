import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

// AmarFoshol footer with quick navigation links and newsletter
export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-green-100 bg-[#f5faef] text-[#172b24]">
      {/* Newsletter */}
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-gradient-to-r from-[#087f43] to-[#159447] px-7 py-9 text-white md:flex-row md:px-12 md:py-10">
          <div>
            <span className="text-sm font-semibold uppercase tracking-widest text-green-100">
              {t("footer.stayConnected")}
            </span>
            <h2 className="mt-2 text-2xl font-bold md:text-3xl">
              {t("footer.newsletterHeading")}
            </h2>
            <p className="mt-2 text-sm text-green-50 md:text-base">
              {t("footer.newsletterDesc")}
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              alert(t("footer.newsletterThankYou"));
            }}
            className="flex w-full rounded-full bg-white p-1.5 shadow-lg md:w-auto"
          >
            <input
              type="email"
              placeholder={t("footer.emailPlaceholder")}
              required
              className="w-full min-w-0 rounded-full px-4 py-2.5 text-sm text-gray-800 outline-none md:w-60"
            />
            <button
              type="submit"
              className="whitespace-nowrap rounded-full bg-[#087f43] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#066b37]"
            >
              {t("footer.subscribeBtn")}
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
                {t("common.brandName")}<span className="text-[#45a82e]">{t("common.brandHighlight")}</span>
              </span>
            </Link>

            <p className="mt-5 max-w-xs text-sm leading-7 text-gray-600">
              {t("footer.brandDescription")}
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
            <h3 className="mb-5 text-lg font-bold">{t("footer.quickLinks")}</h3>
            <ul className="space-y-3 text-sm text-gray-600">
              <li>
                <Link to="/" className="transition hover:text-green-700">
                  {t("footer.links.home")}
                </Link>
              </li>
              <li>
                <Link to="/marketplace" className="transition hover:text-green-700">
                  {t("footer.links.marketplace")}
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="transition hover:text-green-700">
                  {t("footer.links.howItWorks")}
                </Link>
              </li>
              <li>
                <Link to="/#about" className="transition hover:text-green-700">
                  {t("footer.links.aboutUs")}
                </Link>
              </li>
              <li>
                <Link to="/#about" className="transition hover:text-green-700">
                  {t("footer.links.contactUs")}
                </Link>
              </li>
            </ul>
          </div>

          {/* For Users */}
          <div>
            <h3 className="mb-5 text-lg font-bold">{t("footer.forCommunity")}</h3>
            <ul className="space-y-3 text-sm text-gray-600">
              <li>
                <Link to="/marketplace" className="transition hover:text-green-700">
                  {t("footer.communityLinks.browseProducts")}
                </Link>
              </li>
              <li>
                <Link to="/register" className="transition hover:text-green-700">
                  {t("footer.communityLinks.becomeFarmer")}
                </Link>
              </li>
              <li>
                <Link to="/register" className="transition hover:text-green-700">
                  {t("footer.communityLinks.createBuyerAccount")}
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition hover:text-green-700">
                  {t("footer.communityLinks.farmerLogin")}
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition hover:text-green-700">
                  {t("footer.communityLinks.buyerLogin")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-5 text-lg font-bold">{t("footer.getInTouch")}</h3>
            <ul className="space-y-4 text-sm text-gray-600">
              <li className="flex items-start gap-3">
                <span className="text-xl">📍</span>
                <span>
                  {t("footer.country")}
                  <br />
                  <span className="text-gray-500">
                    {t("footer.supportingLocal")}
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
                {t("footer.pillTag")}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-green-200 pt-6 text-sm text-gray-500 md:flex-row">
          <p className="text-center md:text-left">
            © {new Date().getFullYear()} {t("common.brandName")}{t("common.brandHighlight")}. {t("footer.copyright")}
          </p>

          <div className="flex flex-wrap justify-center gap-5">
            <Link to="/#about" className="transition hover:text-green-700">
              {t("footer.privacyPolicy")}
            </Link>
            <Link to="/#about" className="transition hover:text-green-700">
              {t("footer.termsConditions")}
            </Link>
          </div>

          <p className="text-center">
            {t("footer.madeWithLove")} <span className="text-red-500">♥</span> {t("footer.forBangladesh")}
          </p>
        </div>
      </div>
    </footer>
  );
}
