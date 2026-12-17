// The build collects locales/*.json and bundles them into the standalone app.
export const catalogs = FOLIO_CATALOGS;
const fallback = "en";
const storageKey = "folio.locale";

export function initialLanguage() {
  try {
    const saved = localStorage.getItem(storageKey);
    return Object.hasOwn(catalogs, saved) ? saved : fallback;
  } catch {
    return fallback;
  }
}

export function saveLanguage(language) {
  try {
    localStorage.setItem(storageKey, language);
  } catch {
    // Local file viewers may restrict storage. React still holds the current choice.
  }
}

export function createI18n(language) {
  const messages = catalogs[language] ?? catalogs[fallback];
  const plural = new Intl.PluralRules(language);
  const englishPlural = new Intl.PluralRules(fallback);
  const numbers = new Intl.NumberFormat(language);
  const sizes = new Intl.NumberFormat(language, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const dates = new Intl.DateTimeFormat(language, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const collator = new Intl.Collator(language, {
    numeric: true,
    sensitivity: "base",
  });
  const number = numbers.format;

  function t(key, params = {}) {
    const translated = messages[key];
    const message = translated || catalogs[fallback][key];
    const rules = translated ? plural : englishPlural;
    const template =
      typeof message === "string"
        ? message
        : message[rules.select(params.count)] || message.other;
    return template.replace(/\{(\w+)\}/g, (_, name) => {
      const value = params[name];
      return typeof value === "number" ? number(value) : value;
    });
  }
  function bytes(size) {
    if (size < 1024) return number(size) + " B";
    if (size < 1048576) return sizes.format(size / 1024) + " KB";
    return sizes.format(size / 1048576) + " MB";
  }

  return {
    t,
    number,
    bytes,
    stamp: dates.format,
    compare: collator.compare,
    labels: ["review", "approved", "reference"].map((key) => t(key)),
    places: Object.fromEntries(
      ["root", "recent", "stars", "trash"].map((key) => [key, t(key)]),
    ),
  };
}
