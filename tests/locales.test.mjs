import { test } from "node:test";
import assert from "node:assert/strict";
import { catalogs, createI18n } from "../packages/locales/index.ts";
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
    if (file === "ko.json")
      assert.deepEqual(
        Object.keys(messages).sort(),
        Object.keys(catalogs.en).sort(),
      );
    for (const [key, message] of Object.entries(messages)) {
      assert.ok(Object.hasOwn(catalogs.en, key), key);
      if (typeof message !== "string") assert.ok(message.other, key);
      for (const form of forms(message)) {
        assert.ok(form.trim(), key);
        assert.deepEqual(
          variables(form),
          variables(forms(catalogs.en[key])[0]),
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
