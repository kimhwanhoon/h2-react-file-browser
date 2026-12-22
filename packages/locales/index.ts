import en from "./messages/en.json" with { type: "json" };
import ko from "./messages/ko.json" with { type: "json" };

export type MessageKey = keyof typeof en;
type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & {
  other: string;
};
export type Catalog = Partial<Record<MessageKey, string | PluralForms>> & {
  languageName: string;
};
export type Catalogs = Record<string, Catalog>;
export const catalogs: Catalogs = { en, ko };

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
export function createI18n(
  requested: string,
  available: Catalogs = catalogs,
  /** Defaults to the time zone of the runtime. */
  timeZone?: string,
) {
  const language = Object.hasOwn(available, requested) ? requested : "en";
  const messages: Catalog = available[language] ?? en;
  const plural = new Intl.PluralRules(language);
  const englishPlural = new Intl.PluralRules("en");
  const formatLocale = language === "ar" ? "ar-u-nu-arab" : language;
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
      : ["byte", "kilobyte", "megabyte"].map(
          (unit, index) =>
            new Intl.NumberFormat(formatLocale, {
              style: "unit",
              unit,
              unitDisplay: "short",
              minimumFractionDigits: index ? 1 : 0,
              maximumFractionDigits: index ? 1 : 0,
            }),
        );
  function bytes(size = 0) {
    if (units) {
      const index = size < 1024 ? 0 : size < 1048576 ? 1 : 2;
      return units[index].format(size / 1024 ** index);
    }
    if (size < 1024) return number(size) + " B";
    if (size < 1048576) return sizes.format(size / 1024) + " KB";
    return sizes.format(size / 1048576) + " MB";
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
