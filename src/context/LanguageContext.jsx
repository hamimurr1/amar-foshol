import { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import { en } from "../locales/en";
import { bn } from "../locales/bn";

const LanguageContext = createContext(null);

const STORAGE_KEY = "amar_foshol_language";

const translations = {
  en,
  bn,
};

// Set to prevent duplicate console warning spam in development mode
const warnedKeys = new Set();

/**
 * Humanize a dot-notated key path to a user-friendly fallback label
 * e.g. "marketplace.sectionHeading" -> "Section Heading"
 *      "farmerDashboard.addProductBtn" -> "Add Product"
 */
function humanizeKey(keyPath) {
  if (!keyPath || typeof keyPath !== "string") return "";
  const parts = keyPath.split(".");
  let lastPart = parts[parts.length - 1];

  // Clean up common technical suffixes for UI display
  lastPart = lastPart.replace(/(?:Btn|Aria|Label|Text)$/i, "");
  if (!lastPart) lastPart = parts[parts.length - 1];

  const words = lastPart
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();

  return words.replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Interpolate {param} in string templates
 */
function interpolate(template, params) {
  if (typeof template !== "string" || !params || typeof params !== "object") {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (match, paramName) => {
    return paramName in params ? String(params[paramName]) : match;
  });
}

export function LanguageProvider({ children }) {
  // English is the default language for first-time visitors
  const [language, setLanguageState] = useState(() => {
    try {
      const savedLang = localStorage.getItem(STORAGE_KEY);
      if (savedLang === "bn" || savedLang === "en") {
        return savedLang;
      }
    } catch {
      // Ignore localStorage access errors
    }
    return "en";
  });

  const setLanguage = useCallback((newLang) => {
    if (newLang !== "en" && newLang !== "bn") return;
    setLanguageState(newLang);
    try {
      localStorage.setItem(STORAGE_KEY, newLang);
    } catch {
      // Ignore localStorage write errors
    }
  }, []);

  // Sync document html lang attribute
  useEffect(() => {
    document.documentElement.lang = language === "bn" ? "bn" : "en";
  }, [language]);

  /**
   * Helper function to retrieve nested translation keys
   * Supports:
   *  t("navbar.home")
   *  t("farmerDashboard.unit", "Unit")
   *  t("cart.productsCount", { count: 3 })
   */
  const t = useCallback(
    (keyPath, fallbackOrParams = "", maybeParams = null) => {
      let fallback = "";
      let params = null;

      if (typeof fallbackOrParams === "object" && fallbackOrParams !== null) {
        params = fallbackOrParams;
      } else {
        fallback = typeof fallbackOrParams === "string" ? fallbackOrParams : "";
        if (typeof maybeParams === "object" && maybeParams !== null) {
          params = maybeParams;
        }
      }

      if (!keyPath) return fallback;

      const keys = keyPath.split(".");
      let current = translations[language];

      for (const k of keys) {
        if (current && typeof current === "object" && k in current) {
          current = current[k];
        } else {
          current = undefined;
          break;
        }
      }

      if (current !== undefined) {
        return interpolate(current, params);
      }

      // Fallback to English if translation is missing in current language
      let enFallback = translations.en;
      for (const ek of keys) {
        if (enFallback && typeof enFallback === "object" && ek in enFallback) {
          enFallback = enFallback[ek];
        } else {
          enFallback = undefined;
          break;
        }
      }

      if (enFallback !== undefined) {
        if (import.meta.env.DEV && language !== "en") {
          const warnId = `bn_missing_${keyPath}`;
          if (!warnedKeys.has(warnId)) {
            warnedKeys.add(warnId);
            console.warn(
              `[LanguageContext] Missing "${language}" translation for key: "${keyPath}". Falling back to English.`
            );
          }
        }
        return interpolate(enFallback, params);
      }

      // Missing across all dictionaries
      if (import.meta.env.DEV) {
        const warnId = `all_missing_${keyPath}`;
        if (!warnedKeys.has(warnId)) {
          warnedKeys.add(warnId);
          console.warn(
            `[LanguageContext] Missing translation for key: "${keyPath}" across all dictionaries.`
          );
        }
      }

      if (fallback) {
        return interpolate(fallback, params);
      }

      // Safe fallback strategy: never display raw technical keys like marketplace.sectionHeading
      return humanizeKey(keyPath);
    },
    [language]
  );

  /**
   * Format numbers to appropriate locale (en-US or bn-BD)
   * e.g. formatNumber(1250) -> "1,250" (en) or "১,২৫০" (bn)
   */
  const formatNumber = useCallback(
    (num) => {
      if (num === null || num === undefined || isNaN(num)) return num;
      const locale = language === "bn" ? "bn-BD" : "en-US";
      return new Intl.NumberFormat(locale).format(num);
    },
    [language]
  );

  /**
   * Format currency display with BDT convention
   * e.g. formatPrice(45) -> "৳45" (en) or "৳৪৫" (bn)
   */
  const formatPrice = useCallback(
    (amount) => {
      if (amount === null || amount === undefined || isNaN(amount)) return "";
      return `৳${formatNumber(amount)}`;
    },
    [formatNumber]
  );

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t,
      formatNumber,
      formatPrice,
      isBangla: language === "bn",
    }),
    [language, setLanguage, t, formatNumber, formatPrice]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
