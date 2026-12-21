import { test } from "node:test";
import assert from "node:assert/strict";
import {
  transferEntries,
  trashEntries,
  deleteEntries,
  restoreFiles,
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
