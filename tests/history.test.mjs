import test from "node:test";
import assert from "node:assert/strict";
import {
  recordEdit,
  stepEdit,
  updateEntries,
  transferEntries,
  trashEntries,
  restoreFiles,
} from "../packages/core/index.ts";

const initial = { undo: [], redo: [] };
const folder = { id: "f", folder: true, name: "work", parent: "root", date: 1 };
const first = { id: "a", name: "logo.png", parent: "root", date: 1 };
const second = { ...first, id: "b", parent: "f" };
const items = [folder, first, second];
const view = (items, place = "root") => ({ items, place, query: "" });

test("rename, trash and restore can be undone and redone in order", () => {
  const renamed = updateEntries(items, ["a"], { name: "new.png" });
  const deleted = trashEntries(renamed, ["a"]);
  const restored = restoreFiles(deleted, ["a"]);
  const states = [
    view(items),
    view(renamed),
    view(deleted, "trash"),
    view(restored, "trash"),
  ];
  let history = initial;
  for (let i = 1; i < states.length; i++)
    history = recordEdit(history, states[i - 1], states[i].items);
  let state = states.at(-1);
  for (const direction of ["undo", "redo"]) {
    const targets = direction === "undo" ? [2, 1, 0] : [1, 2, 3];
    for (const i of targets) {
      const next = stepEdit(history, state, direction);
      assert.equal(next.snapshot, states[i]);
      state = next.snapshot;
      history = next.history;
    }
    assert.equal(stepEdit(history, state, direction), undefined);
  }
});

test("mixed batch skips missing and already placed entries, including during replay", () => {
  const moved = transferEntries(items, ["a", "b", "absent"], "f");
  assert.equal(moved.count, 1);
  assert.equal(moved.items[1].name, "logo (2).png");
  const history = recordEdit(initial, view(items), moved.items);
  const back = stepEdit(history, view(moved.items), "undo");
  const forward = stepEdit(back.history, back.snapshot, "redo");
  assert.equal(back.snapshot.items[1], first);
  assert.equal(forward.snapshot.items[1], moved.items[1]);
  for (const snapshot of [forward.snapshot, back.snapshot])
    assert.equal(snapshot.items[2], second);
});

test("no-op and blocked operations preserve redo until the next successful edit", () => {
  const changed = updateEntries(items, ["a"], { star: true });
  const { history } = stepEdit(
    recordEdit(initial, view(items), changed),
    view(changed),
    "undo",
  );
  const unchanged = [
    updateEntries(items, ["a"], { name: first.name }),
    transferEntries(items, ["f"], "f").items,
    transferEntries(items, ["b"], "f").items,
    restoreFiles(items, ["absent"]),
  ];
  for (const next of unchanged)
    assert.equal(recordEdit(history, view(items), next), history);
  assert.equal(history.redo.length, 1);
  assert.equal(
    recordEdit(history, view(items), trashEntries(items, ["f"])).redo.length,
    0,
  );
});

test("retains the most recent 50 edits", () => {
  let history = initial;
  let current = items;
  for (let i = 0; i < 60; i++) {
    const next = updateEntries(current, ["a"], { name: String(i) });
    history = recordEdit(history, view(current), next);
    current = next;
  }
  assert.equal(history.undo.length, 50);
  assert.equal(history.undo[0].items[1].name, "9");
});
