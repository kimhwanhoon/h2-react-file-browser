import test from "node:test";
import assert from "node:assert/strict";
import { surfaceShortcut } from "../packages/react/shortcuts.ts";
test("palette, search and Quick Look ignore composition, editors and selection modifiers", () => {
  for (const [key, ctrlKey, expected] of [
    ["k", true, "commands"],
    ["/", false, "search"],
    [" ", false, "quick"],
  ]) {
    const e = { key, ctrlKey };
    assert.equal(surfaceShortcut(e, false), expected);
    assert.equal(surfaceShortcut(e, true), undefined);
    assert.equal(
      surfaceShortcut({ ...e, isComposing: true }, false),
      undefined,
    );
    assert.equal(surfaceShortcut({ ...e, shiftKey: true }, false), undefined);
  }
  assert.equal(surfaceShortcut({ key: "K", metaKey: true }, false), "commands");
  assert.equal(surfaceShortcut({ key: " ", ctrlKey: true }, false), undefined);
});
