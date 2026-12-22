import { test } from "node:test";
import assert from "node:assert/strict";
import {
  transferEntries,
  trashEntries,
  deleteEntries,
  purgeEntries,
  restoreFiles,
  totalSize,
  visibleEntries,
} from "../packages/core/index.ts";
const root = { id: "a", parent: "root", name: "Books", folder: true, date: 1 };
const child = { ...root, id: "b", parent: "a", name: "Fiction" };
const note = { id: "c", parent: "b", name: "notes.md", date: 1 };
const other = { ...note, id: "d", parent: "root" };
const items = [note, child, root, other];
test("ancestor selection collapses and copies remap child IDs regardless of input order", () => {
  let i = 0;
  const copy = transferEntries(items, ["a", "b", "c"], "root", () =>
    String(++i),
  );
  assert.equal(copy.count, 1);
  assert.equal(copy.items.length, 7);
  const [file, sub, top] = copy.items.slice(4);
  assert.equal(top.name, "Books (2)");
  assert.equal(file.parent, sub.id);
  assert.equal(sub.parent, top.id);
  assert.equal(new Set(copy.items.map((x) => x.id)).size, 7);
});
test("reject self and descendant destinations before moving any siblings", () => {
  for (const dest of ["a", "b"]) {
    const result = transferEntries(items, ["a", "d"], dest);
    assert.equal(result.blocked, true);
    assert.deepEqual(result.items, items);
  }
  assert.equal(
    transferEntries(items, ["d"], "b").items[3].name,
    "notes (2).md",
  );
  assert.equal(transferEntries(items, ["b"], "root").items[0].parent, "b");
});
test("trash and restore a branch without reviving previously deleted files", () => {
  const removed = trashEntries(trashEntries(items, ["c"]), ["a"]);
  assert.deepEqual(
    visibleEntries(removed, {
      place: "trash",
      query: "",
      sort: "name",
      language: "en",
    }).map((x) => x.id),
    ["a", "c"],
  );
  const result = restoreFiles(removed, ["a"]);
  assert.equal(result[0].deleted, true);
  assert.equal(result[1].deleted, false);
  assert.equal(restoreFiles(removed, ["c"])[0].name, "notes (2).md");
  assert.equal(restoreFiles(removed, ["c"])[0].parent, "root");
});

test("permanent deletion removes the branch even when a descendant was already trashed", () => {
  const withTrash = trashEntries(items, ["c"]);
  const next = deleteEntries(withTrash, ["a", "b", "missing"]);
  assert.deepEqual(next, [other]);
  assert.equal(next[0], other);
  assert.equal(withTrash.length, 4);
  assert.equal(withTrash[0].deleted, true);
  assert.deepEqual(deleteEntries(withTrash, ["c"]), withTrash);
});

test("Trash keeps its folders whole except for the entries taken out", () => {
  const row = (id, parent, trashRoot, extra) => ({
    id,
    name: id,
    parent,
    date: 1,
    deleted: true,
    trashRoot,
    ...extra,
  });
  const trash = [
    row("top", "root", "top", { folder: true }),
    row("sub", "top", "top", { folder: true }),
    row("x", "sub", "top"),
    row("y", "top", "top"),
    // Trashed on its own before the folder.
    row("own", "top", "own"),
  ];
  const ids = (items) => items.map((item) => item.id);
  assert.deepEqual(ids(purgeEntries(trash, ["top"])), ["own"]);
  assert.deepEqual(ids(purgeEntries(trash, ["sub"])), ["top", "y", "own"]);
  const live = [{ ...trash[0], deleted: false }];
  assert.deepEqual(purgeEntries(live, ["top"]), live);
  const restored = restoreFiles(trash, ["sub"]);
  assert.deepEqual(
    restored.map((item) => [item.id, item.parent, !!item.deleted]),
    [
      ["top", "root", true],
      ["sub", "root", false],
      ["x", "sub", false],
      ["y", "top", true],
      ["own", "top", true],
    ],
  );
  const list = (place) =>
    ids(
      visibleEntries(trash, { place, query: "", language: "en", sort: "name" }),
    );
  assert.deepEqual(list("trash"), ["own", "top"]);
  assert.deepEqual(list("trash:top"), ["sub", "y"]);
});

test("the total size covers folders and is unknown when a size is", () => {
  const items = [
    { id: "f", name: "f", parent: "root", date: 1, folder: true },
    { id: "a", name: "a", parent: "f", date: 1, size: 3 },
    { id: "b", name: "b", parent: "root", date: 1, size: 4 },
    { id: "c", name: "c", parent: "root", date: 1 },
  ];
  assert.equal(totalSize(items, ["f", "a", "b"]), 7);
  assert.equal(totalSize(items, ["b", "c"]), undefined);
});
