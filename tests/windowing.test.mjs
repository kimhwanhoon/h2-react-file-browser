import test from "node:test";
import assert from "node:assert/strict";
import { fileWindow, keyboardIndex } from "../packages/react/windowing.ts";
test("windowed rows preserve full scroll height and cover partial final lines", () => {
  for (const cols of [1, 3, 7])
    for (const offset of [-500, 0, 55555, 600000]) {
      const { start, end, top, bottom } = fileWindow(
        10000,
        cols,
        60,
        offset,
        800,
      );
      assert.ok(start < end && end <= 10000 && end - start <= cols * 25);
      assert.equal(
        top + Math.ceil((end - start) / cols) * 60 + bottom,
        Math.ceil(10000 / cols) * 60,
      );
      assert.equal(start % cols, 0);
    }
});
test("keyboard targets use absolute indexes beyond mounted rows", () => {
  assert.equal(keyboardIndex("End", 9, 10000, 4), 9999);
  assert.equal(keyboardIndex("ArrowUp", 603, 10000, 4), 599);
  assert.equal(keyboardIndex("Home", 603, 10000, 4), 0);
  assert.equal(keyboardIndex("ArrowDown", 9999, 10000, 4), 9999);
});
