import ar from "./messages/ar.json" with { type: "json" };
import de from "./messages/de.json" with { type: "json" };
import en from "./messages/en.json" with { type: "json" };
import es from "./messages/es.json" with { type: "json" };
import fr from "./messages/fr.json" with { type: "json" };
import ja from "./messages/ja.json" with { type: "json" };
import ko from "./messages/ko.json" with { type: "json" };
import zhCN from "./messages/zh-CN.json" with { type: "json" };

export type MessageKey = keyof typeof en;
type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & {
  other: string;
};
export type Catalog = Partial<Record<MessageKey, string | PluralForms>> & {
  languageName: string;
};
export type Catalogs = Record<string, Catalog>;
export const catalogs: Catalogs = {
  en,
  ko,
  ja,
  "zh-CN": zhCN,
  es,
  fr,
  de,
  ar,
};

export function isLanguageTag(code: string) {
  try {
    return !!Intl.getCanonicalLocales(code).length;
  } catch {
    return false;
  }
}
export function localeDirection(code: string): "ltr" | "rtl" {
  const script = new Intl.Locale(code).maximize().script;
  return script &&
    [
      "Arab",
      "Hebr",
      "Syrc",
      "Thaa",
      "Nkoo",
      "Adlm",
      "Rohg",
      "Samr",
      "Mand",
      "Yezi",
    ].includes(script)
    ? "rtl"
    : "ltr";
}
/**
 * The catalog for a requested tag: an exact key, or the same language in the
 * same script. `ko-KR` uses `ko` and `zh-TW` does not use `zh-CN`.
 */
export function matchLocale(requested: string, available: Catalogs) {
  if (!isLanguageTag(requested)) return "en";
  if (Object.hasOwn(available, requested)) return requested;
  const wanted = new Intl.Locale(requested).maximize();
  const matches = Object.keys(available).filter((key) => {
    if (!isLanguageTag(key)) return false;
    const other = new Intl.Locale(key).maximize();
    return other.language === wanted.language && other.script === wanted.script;
  });
  return (
    matches.find(
      (key) => new Intl.Locale(key).maximize().region === wanted.region,
    ) ??
    matches[0] ??
    "en"
  );
}
export function createI18n(
  requested: string,
  available: Catalogs = catalogs,
  /** Defaults to the time zone of the runtime. */
  timeZone?: string,
) {
  const language = matchLocale(requested, available);
  const messages: Catalog = available[language] ?? en;
  const plural = new Intl.PluralRules(language);
  const englishPlural = new Intl.PluralRules("en");
  // Words come from the catalog. Dates and numbers follow the requested region.
  const region =
    isLanguageTag(requested) &&
    (language !== "en" || new Intl.Locale(requested).language === "en")
      ? requested
      : language;
  const formatLocale = /^ar\b(?!.*-u-)/i.test(region)
    ? region + "-u-nu-arab"
    : region;
  const number = new Intl.NumberFormat(formatLocale).format;
  const sizes = new Intl.NumberFormat(formatLocale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const dates = new Intl.DateTimeFormat(formatLocale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone,
  });
  function t(
    key: MessageKey,
    params: Record<string, string | number> = {},
  ): string {
    const translated = messages[key];
    const message: string | PluralForms = translated || en[key];
    const rules = translated ? plural : englishPlural;
    const template =
      typeof message === "string"
        ? message
        : message[rules.select(Number(params.count))] || message.other;
    return template.replace(/\{(\w+)\}/g, (_, name: string) => {
      const value = params[name];
      return typeof value === "number" ? number(value) : value;
    });
  }
  // Preserve the original English and Korean byte labels.
  const units =
    language === "en" || language === "ko"
      ? null
      : ["byte", "kilobyte", "megabyte", "gigabyte", "terabyte"].map(
          (unit, index) =>
            new Intl.NumberFormat(formatLocale, {
              style: "unit",
              unit,
              unitDisplay: "short",
              minimumFractionDigits: index ? 1 : 0,
              maximumFractionDigits: index ? 1 : 0,
            }),
        );
  /** An unknown size is a dash, so it does not read as an empty file. */
  function bytes(size?: number) {
    if (size === undefined || !Number.isFinite(size)) return "—";
    let index = 0;
    while (index < 4 && size >= 1024 ** (index + 1)) index++;
    const value = size / 1024 ** index;
    if (units) return units[index].format(value);
    return index
      ? sizes.format(value) + " " + "KMGT"[index - 1] + "B"
      : number(value) + " B";
  }
  const places: Record<string, string> = {
    root: t("root"),
    recent: t("recent"),
    stars: t("stars"),
    trash: t("trash"),
  };
  return {
    t,
    number,
    bytes,
    /** An invalid date is blank. It must not take the host app down. */
    stamp: (value: number) =>
      Number.isFinite(value) && Math.abs(value) <= 8.64e15
        ? dates.format(value)
        : "",
    language,
    labels: [t("review"), t("approved"), t("reference")],
    places,
  };
}
