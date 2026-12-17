import test from "node:test";
import assert from "node:assert/strict";
import { describeAction } from "../packages/react/actions.ts";
import { transferEntries } from "../packages/core/index.ts";
const entries = [
  { id: "f", parent: "root", name: "Drafts", folder: true, date: 1 },
  { id: "x", name: "file.txt", parent: "f", date: 1 },
  { id: "y", name: "other.txt", parent: "root", date: 1 },
];
test("batch metadata includes only affected IDs and maps deep copies", () => {
  const moved = transferEntries(entries, ["x", "y"], "f");
  assert.deepEqual(
    describeAction(entries, moved.items, { type: "move", targetId: "f" }).ids,
    ["y"],
  );
  let n = 0;
  const { items, copies } = transferEntries(entries, ["f", "x"], "root", () =>
    String(++n),
  );
  const event = describeAction(entries, items, {
    type: "copy",
    targetId: "root",
    copies,
  });
  assert.equal(event.nextFiles, items);
  assert.deepEqual(event.ids, [event.copies.get("f"), event.copies.get("x")]);
  assert.deepEqual(
    describeAction(items, entries, { type: "undo" }).ids,
    event.ids,
  );
});
