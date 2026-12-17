import test from "node:test";
import assert from "node:assert/strict";
import { resolveAppearance } from "../packages/react/appearance.ts";
test("system changes follow the device and explicit choices retain reduced motion", () => {
  for (const dark of [true, false]) {
    for (const theme of ["system", "dark", "light"]) {
      const prefs = { theme, reduceMotion: false };
      assert.deepEqual(resolveAppearance(prefs, dark, false), {
        theme: theme === "system" ? (dark ? "dark" : "light") : theme,
        reduceMotion: false,
      });
      assert.ok(resolveAppearance(prefs, dark, true).reduceMotion);
      assert.ok(
        resolveAppearance({ ...prefs, reduceMotion: true }, dark, false)
          .reduceMotion,
      );
    }
  }
});
