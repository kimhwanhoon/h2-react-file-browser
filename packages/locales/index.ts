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

export function createI18n(requested: string, available: Catalogs = catalogs) {
  const language = Object.hasOwn(available, requested) ? requested : "en";
  const messages: Catalog = available[language] ?? en;
  const plural = new Intl.PluralRules(language);
  const englishPlural = new Intl.PluralRules("en");
  const number = new Intl.NumberFormat(language).format;
  const sizes = new Intl.NumberFormat(language, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const dates = new Intl.DateTimeFormat(language, {
    year: "numeric",
    month: "short",
    day: "numeric",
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
  function bytes(size = 0) {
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
    stamp: dates.format,
    language,
    labels: [t("review"), t("approved"), t("reference")],
    places,
  };
}
