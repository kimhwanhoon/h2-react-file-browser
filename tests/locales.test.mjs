import { test } from "node:test";
import assert from "node:assert/strict";
import {
  catalogs,
  createI18n,
  localeDirection,
} from "../packages/locales/index.ts";
import { readdirSync, readFileSync } from "node:fs";

const directory = new URL("../packages/locales/messages/", import.meta.url);
const forms = (message) =>
  typeof message === "string" ? [message] : Object.values(message);
const variables = (text) =>
  Array.from(text.matchAll(/\{(\w+)\}/g), (match) => match[1]).sort();

for (const file of readdirSync(directory).filter((name) =>
  name.endsWith(".json"),
)) {
  test(file + " contains valid placeholders and plural forms", () => {
    Intl.getCanonicalLocales(file.slice(0, -5));
    const messages = JSON.parse(readFileSync(new URL(file, directory), "utf8"));
    assert.ok(messages.languageName);
    if (
      ["ko", "ja", "zh-CN", "es", "fr", "de", "ar"].includes(file.slice(0, -5))
    )
      assert.deepEqual(
        Object.keys(messages).sort(),
        Object.keys(catalogs.en).sort(),
      );
    for (const [key, message] of Object.entries(messages)) {
      assert.ok(Object.hasOwn(catalogs.en, key), key);
      if (typeof message !== "string") assert.ok(message.other, key);
      for (const [category, form] of Object.entries(
        typeof message === "string" ? { other: message } : message,
      )) {
        const implicitCount =
          file === "ar.json" && ["zero", "one", "two"].includes(category);
        assert.ok(form.trim(), key);
        assert.deepEqual(
          variables(form),
          variables(forms(catalogs.en[key])[0]).filter(
            (v) => !implicitCount || v !== "count",
          ),
          key,
        );
      }
    }
  });
}
test("a partial locale falls back with English plural rules and local number formatting", () => {
  const { t, number } = createI18n("fr", {
    fr: { languageName: "Français", root: "Tous les fichiers" },
  });
  assert.equal(t("root"), "Tous les fichiers");
  assert.equal(t("fileCount", { count: 0 }), "0 files");
  assert.equal(t("fileCount", { count: 1 }), "1 file");
  assert.equal(number(12.5), "12,5");
  assert.equal(createI18n("ko").t("fileCount", { count: 2 }), "파일 2개");
  assert.equal(createI18n("unknown").language, "en");
});
test("status and retry labels follow the host locale", () => {
  for (const [language, labels] of [
    ["en", ["Loading files…", "Couldn’t load files.", "Try again"]],
    ["ko", ["파일을 불러오는 중…", "파일을 불러오지 못했습니다.", "다시 시도"]],
  ]) {
    const { t } = createI18n(language);
    assert.deepEqual(
      ["loadingFiles", "loadError", "retry"].map((key) => t(key)),
      labels,
    );
  }
});
test("optional languages preserve file names and format counts, dates and sizes", () => {
  assert.deepEqual(Object.keys(catalogs), ["en", "ko"]);
  for (const code of ["ja", "zh-CN", "es", "fr", "de"]) {
    const pack = JSON.parse(
      readFileSync(new URL(code + ".json", directory), "utf8"),
    );
    const api = createI18n(code, { [code]: pack });
    assert.equal(api.language, code);
    assert.ok(api.t("selectItem", { name: "旅行.AVI" }).includes("旅行.AVI"));
    assert.equal(
      api.stamp(0),
      new Intl.DateTimeFormat(code, {
        year: "numeric",
        month: "short",
        day: "numeric",
      }).format(0),
    );
    assert.ok(api.bytes(1536).includes(api.number(1.5)));
    assert.ok(api.t("fileCount", { count: 2 }).includes(api.number(2)));
    if (["fr", "es", "de"].includes(code))
      assert.notEqual(
        api.t("fileCount", { count: 1 }).replace("1", ""),
        api.t("fileCount", { count: 2 }).replace("2", ""),
      );
  }
});
test("Arabic covers all six plural categories and formats numbers and dates", () => {
  const ar = JSON.parse(readFileSync(new URL("ar.json", directory), "utf8"));
  const api = createI18n("ar", { ar });
  assert.deepEqual(
    [0, 1, 2, 3, 11, 100].map((count) => api.t("fileCount", { count })),
    ["لا توجد ملفات", "ملف واحد", "ملفان", "٣ ملفات", "١١ ملفًا", "١٠٠ ملف"],
  );
  assert.match(
    api.t("moved", { count: 2, folder: "Archive" }),
    /عنصرين.*Archive/,
  );
  assert.match(api.stamp(Date.UTC(2026, 1, 15)), /٢٠٢٦/);
  assert.match(api.bytes(1536), /١٫٥/);
  assert.deepEqual(
    ["ar", "ar-EG", "en", "ar-Latn", "fa", "he"].map(localeDirection),
    ["rtl", "rtl", "ltr", "ltr", "rtl", "rtl"],
  );
});
