import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";

// 404 Not Found page styled with AmarFoshol's green agricultural theme
export default function NotFound() {
  const { t } = useLanguage();

  return (
    <main className="flex min-h-[75vh] flex-col items-center justify-center bg-[#f8faf7] px-5 py-16 text-center">
      <div className="mx-auto max-w-lg rounded-3xl border border-green-100 bg-white p-8 shadow-xl shadow-green-900/5 sm:p-12">
        {/* Agricultural 404 Icon */}
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-green-100 text-5xl">
          🌾
        </div>

        {/* 404 Header */}
        <span className="mt-6 inline-block rounded-full bg-green-200 px-4 py-1 text-xs font-extrabold uppercase tracking-widest text-green-800">
          {t("notFound.errorTag")}
        </span>

        <h1 className="mt-3 text-3xl font-extrabold text-slate-900 sm:text-4xl">
          {t("notFound.heading")}
        </h1>

        <p className="mt-3 text-base leading-relaxed text-slate-600">
          {t("notFound.description")}
        </p>

        {/* Action Navigation Buttons */}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            to="/"
            className="amar-primary-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-7 font-semibold text-white shadow-md transition"
          >
            {t("notFound.backToHome")}
          </Link>

          <Link
            to="/marketplace"
            className="amar-secondary-btn inline-flex min-h-12 items-center justify-center rounded-full border border-green-700 bg-white px-7 font-semibold text-green-800 shadow-sm transition hover:bg-green-50"
          >
            {t("notFound.exploreMarketplace")}
          </Link>
        </div>
      </div>
    </main>
  );
}
