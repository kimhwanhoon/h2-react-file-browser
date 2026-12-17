import test from "node:test";
import assert from "node:assert/strict";
import {
  moveFiles,
  restoreFiles,
  toggleSelection,
  rangeSelection,
  columnEntries,
  retainVisible,
  reconcileLocation,
  updateEntries,
  visibleEntries,
  reserveName,
  nameError,
} from "../packages/core/index.ts";

const folder = {
  id: "f",
  name: "Design",
  folder: true,
  parent: "root",
  date: 1,
};
const file = {
  id: "a",
  name: "Art 2.png",
  parent: "root",
  date: 2,
  tag: 0,
  size: 12,
};
const other = {
  ...file,
  id: "b",
  name: "Art 10.png",
  parent: "f",
  date: 3,
  star: true,
  size: 16,
};
const removed = { ...file, id: "c", deleted: true, star: true };
const items = [folder, file, other, removed];
const select = (place, query = "", sort = "name") =>
  visibleEntries(items, { place, query, sort, language: "en" }).map(
    (x) => x.id,
  );

test("search spans folders and isolates trash", () => {
  assert.deepEqual(select("root", "  ART "), ["a", "b"]);
  assert.deepEqual(select("trash", "art"), ["c"]);
  assert.deepEqual(select("stars"), ["b"]);
  assert.deepEqual(select("tag0", "", "size"), ["b", "a"]);
  assert.deepEqual(select("f"), ["b"]);
  assert.deepEqual(select("recent", "", "newest"), ["b", "a"]);
});

test("selection and edits use stable IDs and leave the previous snapshot intact", () => {
  const selection = toggleSelection(["b"], "a");
  assert.deepEqual(toggleSelection(selection, "b"), ["a"]);
  const next = updateEntries(items, selection, { deleted: true });
  assert.equal(next[1].deleted, true);
  assert.equal(next[0], folder);
  assert.equal(file.deleted, undefined);
});

test("batch move reserves names in order and skips ineligible IDs", () => {
  const duplicate = { ...file, id: "d" };
  const conflict = { ...file, id: "e", parent: "f" };
  const result = moveFiles(
    [...items, duplicate, conflict],
    ["a", "b", "c", "d", "f"],
    "f",
  );
  assert.equal(result.count, 2);
  assert.equal(result.items[1].name, "Art 2 (2).png");
  assert.equal(result.items[4].name, "Art 2 (3).png");
  assert.equal(result.items[3], removed);
  assert.equal(file.parent, "root");
  assert.throws(() => moveFiles(items, ["a"], "missing"), RangeError);
});

test("restore resolves conflicts independently per parent", () => {
  const next = restoreFiles(
    [...items, { ...removed, id: "d", parent: "f" }],
    ["c", "d"],
  );
  assert.equal(next[3].name, "Art 2 (2).png");
  assert.equal(next[4].name, "Art 2.png");
  assert.equal(next[3].deleted, false);
  assert.equal(removed.deleted, true);
});

test("validation and hidden names preserve extensions and folder scope", () => {
  assert.equal(nameError(items, "  ", "root"), "invalidName");
  assert.equal(nameError(items, "a/b", "root"), "invalidName");
  assert.equal(nameError(items, file.name, "root"), "duplicate");
  assert.equal(nameError(items, file.name, "root", file.id), undefined);
  assert.equal(nameError(items, file.name, "f"), undefined);
  assert.equal(reserveName(".env", new Set([".env"])), ".env (2)");
});
import { normalizeTree, folderIndex } from "../packages/core/index.ts";
test("deep paths preserve IDs and recover broken ancestors and cycles", () => {
  const deep = { ...folder, id: "deep", parent: folder.id };
  const leaf = { ...folder, id: "leaf", parent: deep.id };
  const chain = [leaf, deep, folder];
  assert.equal(normalizeTree(chain), chain);
  assert.deepEqual(
    folderIndex(chain)
      .path("leaf")
      .map((x) => x.id),
    ["f", "deep", "leaf"],
  );
  const bad = [
    { ...deep, parent: "leaf" },
    leaf,
    { ...folder, parent: "missing" },
    { ...file, parent: "a" },
  ];
  const fixed = normalizeTree(bad);
  assert.deepEqual(
    fixed.map((x) => x.parent),
    ["leaf", "root", "root", "root"],
  );
  assert.equal(normalizeTree(fixed), fixed);
  assert.equal(folderIndex(fixed).path("deep").length, 2);
});
test("ranges use the displayed order and handle a filtered-out anchor", () => {
  const order = ["dir", "c", "a", "b"];
  assert.deepEqual(rangeSelection(order, "b", "c"), ["c", "a", "b"]);
  assert.deepEqual(rangeSelection(order, "dir", "a"), ["dir", "c", "a"]);
  assert.deepEqual(rangeSelection(order, "missing", "a"), ["a"]);
  assert.deepEqual(rangeSelection(order, "c", "missing"), []);
});

test("columns keep sibling IDs and isolate search and trash", () => {
  const nested = { ...file, id: "deep", parent: folder.id };
  const input = [file, nested, folder, { ...file, id: "gone", deleted: true }];
  const query = { place: folder.id, language: "en", sort: "name", query: "" };
  const ids = (opts) =>
    columnEntries(input, { ...query, ...opts }, [folder]).map((c) =>
      c.rows.map((x) => x.id),
    );
  assert.deepEqual(ids({}), [["f", "a"], ["deep"]]);
  assert.deepEqual(ids({ query: "art" }), [["a", "deep"]]);
  assert.deepEqual(ids({ place: "trash", query: "art" }), [["gone"]]);
});
test("host replacements retain visible IDs and recover removed folders", () => {
  const ids = ["a", "f"];
  const index = new Map([["f", folder]]);
  assert.equal(reconcileLocation("f", index), "f");
  assert.equal(reconcileLocation("f", new Map()), "root");
  assert.equal(reconcileLocation("trash", index), "trash");
  assert.equal(retainVisible(ids, [folder, { ...file, name: "new" }]), ids);
  assert.deepEqual(retainVisible(ids, [file]), ["a"]);
});
