import test from "node:test";
import assert from "node:assert/strict";
import { shortcutMap, surfaceShortcut } from "../packages/react/shortcuts.ts";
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
    // Some layouts type a symbol with Shift.
    assert.equal(
      surfaceShortcut({ ...e, shiftKey: true }, false),
      key === "/" ? expected : undefined,
    );
  }
  assert.equal(surfaceShortcut({ key: "K", metaKey: true }, false), "commands");
  assert.equal(surfaceShortcut({ key: " ", ctrlKey: true }, false), undefined);
});

test("the Mac delete key and other alphabets reach their commands", (t) => {
  const press = (key, extra) => ({ key, ...extra });
  t.mock.getter(globalThis, "navigator", () => ({ platform: "MacIntel" }));
  const mac = shortcutMap();
  assert.equal(mac.match(press("Backspace")), "trash");
  assert.equal(mac.match(press("Backspace", { metaKey: true })), "trash");
  assert.equal(mac.match(press("Delete")), "trash");
  assert.equal(mac.hint("trash"), "⌘ + ⌫");
  assert.equal(
    shortcutMap({ trash: "X" }).match(press("Backspace")),
    undefined,
  );
  assert.equal(
    mac.match(press("ф", { ctrlKey: true, code: "KeyA" })),
    "selectAll",
  );
  assert.equal(mac.match(press("ф", { code: "KeyA" })), undefined);
  t.mock.getter(globalThis, "navigator", () => ({ platform: "Win32" }));
  assert.equal(shortcutMap().match(press("Backspace")), undefined);
  assert.equal(shortcutMap().hint("trash"), "Delete");
});
