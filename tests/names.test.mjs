import test from "node:test";
import assert from "node:assert/strict";
import {
  nameError,
  planRename,
  previewKind,
  reserveName,
  transferEntries,
  usedNames,
  visibleEntries,
} from "../packages/core/index.ts";
import { createI18n } from "../packages/locales/index.ts";
import { accepts } from "../packages/react/intake.ts";

const nfd = (name) => name.normalize("NFD");
const file = (id, name, extra) => ({
  id,
  name,
  parent: "root",
  date: 1,
  ...extra,
});

test("decomposed names match typed names and keep their stored form", () => {
  const items = [file("a", nfd("한글 보고서.txt")), file("b", nfd("Café.txt"))];
  const search = (query) =>
    visibleEntries(items, {
      place: "root",
      query,
      language: "ko",
      sort: "name",
    }).map((item) => item.id);
  assert.deepEqual(search("한글"), ["a"]);
  assert.deepEqual(search(nfd("café")), ["b"]);
  assert.equal(nameError(items, "Café.txt", "root"), "duplicate");
  assert.equal(
    reserveName("Café.txt", usedNames(items, "root")),
    "Café (2).txt",
  );
  assert.equal(items[1].name, nfd("Café.txt"));
});

test("folders are numbered at the end and files before the extension", () => {
  const items = [
    file("f", "Release v1.2", { folder: true }),
    file("a", "notes.txt"),
  ];
  const { items: next } = transferEntries(
    items,
    ["f", "a"],
    "root",
    (
      (n) => () =>
        "copy" + n++
    )(0),
  );
  assert.deepEqual(
    next.slice(2).map((item) => item.name),
    ["Release v1.2 (2)", "notes (2).txt"],
  );
});

test("names that a server cannot store are refused everywhere", () => {
  for (const name of ["", " ", ".", "..", "a/b", "a\\b", "a\tb", "a\0"])
    assert.equal(nameError([], name, "root"), "invalidName", name);
  for (const name of [".env", "a.b.c", "...", "Release v1.2"])
    assert.equal(nameError([], name, "root"), undefined, name);
  const items = [file("a", "photo.jpg")];
  assert.equal(
    planRename(items, ["a"], { find: "photo" })[0].error,
    "invalidName",
  );
  assert.equal(
    planRename([file("a", ".env")], ["a"], { prefix: "x" })[0].name,
    "x.env",
  );
});

test("types follow the file name and ignore MIME parameters", () => {
  const kind = (name, mime) => previewKind(file("a", name, { mime }));
  assert.equal(kind("index.ts", "video/mp2t"), "code");
  assert.equal(kind("index.ts", ""), "code");
  assert.equal(kind("stream.m2ts", "video/mp2t"), "video");
  assert(accepts("a.txt", "text/plain; charset=utf-8", ["text/plain"]));
  assert(!accepts("a.txt", "text/plain; charset=utf-8", ["text/html"]));
});

test("sizes use the largest fitting unit and mark an unknown size", () => {
  const { bytes } = createI18n("en");
  assert.deepEqual(
    [0, 1023, 1024, 5 * 1024 ** 3, 1.5 * 1024 ** 4, 2048 * 1024 ** 4].map(
      (size) => bytes(size),
    ),
    ["0 B", "1,023 B", "1.0 KB", "5.0 GB", "1.5 TB", "2,048.0 TB"],
  );
  assert.equal(bytes(undefined), "—");
  assert.equal(bytes(Number.NaN), "—");
});

test("a key that is not a language tag falls back to English", () => {
  const i18n = createI18n("ko_KR", {
    en: { languageName: "English" },
    ko_KR: { languageName: "한국어", files: "파일" },
  });
  assert.equal(i18n.language, "en");
  assert.equal(i18n.t("files"), "Files");
});

test("regional tags use the catalog of the same language and script", () => {
  const catalog = (languageName) => ({ languageName });
  const available = {
    en: catalog("English"),
    ko: catalog("한국어"),
    "zh-CN": catalog("简体中文"),
    "pt-BR": catalog("Português (Brasil)"),
    "pt-PT": catalog("Português"),
    ar: catalog("العربية"),
  };
  for (const [requested, expected] of [
    ["ko-KR", "ko"],
    ["zh-Hans-CN", "zh-CN"],
    ["zh-TW", "en"],
    ["zh-Hant-HK", "en"],
    ["pt-PT", "pt-PT"],
    ["pt", "pt-BR"],
    ["fr-CA", "en"],
    ["en_US", "en"],
    ["en-", "en"],
  ])
    assert.equal(
      createI18n(requested, available).language,
      expected,
      requested,
    );
  const stamp = (tag) =>
    createI18n(tag, available, "UTC").stamp(Date.UTC(2026, 0, 2));
  assert.equal(stamp("en-GB"), "2 Jan 2026");
  assert.equal(stamp("en"), "Jan 2, 2026");
  assert.equal(stamp("fr-CA"), "Jan 2, 2026");
  assert.match(stamp("ar-EG"), /٢٠٢٦/);
});

test("numbers can be separated and padded", () => {
  const items = [file("a", "photo2.jpg"), file("b", "clip.mov")];
  assert.deepEqual(
    planRename(items, ["a", "b"], { start: 9, separator: "-", digits: 2 }).map(
      (row) => row.name,
    ),
    ["photo2-09.jpg", "clip-10.mov"],
  );
});
