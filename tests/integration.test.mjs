import { test } from "node:test";
import assert from "node:assert/strict";
import {
  accepts,
  validateFiles,
  collectDrop,
} from "../packages/react/intake.ts";
import { permissionChecks } from "../packages/react/permissions.ts";

test("picker and import rules support MIME groups and case-insensitive extensions", () => {
  assert.ok(accepts("photo.PNG", undefined, [".png"]));
  assert.ok(accepts("photo", "image/png", ["image/*"]));
  assert.ok(accepts("report", "application/pdf", ["application/pdf"]));
  assert.equal(accepts("x.png.exe", "", [".png"]), false);
  const input = [new File(["a"], "one.txt"), new File(["b"], "two.txt")];
  assert.equal(validateFiles(input, { maxFiles: 0 }).files.length, 0);
  assert.deepEqual(validateFiles(input, { allowMultiple: false }).files, [
    input[0],
  ]);
});

test("dropped folders require explicit opt-in and all reader batches are checked", async () => {
  const entries = [new File(["file"], "large.txt"), new File(["a"], "ok.txt")];
  function directory() {
    let index = 0;
    const reader = {
      readEntries(ok) {
        const f = entries[index++];
        ok(f ? [{ isFile: true, file: (cb) => cb(f) }] : []);
      },
    };
    const item = {
      kind: "file",
      webkitGetAsEntry: () => ({
        name: "directory",
        isDirectory: true,
        createReader: () => reader,
      }),
      getAsFile: () => null,
    };
    return { items: [item] };
  }
  assert.equal(
    (await collectDrop(directory(), false)).rejected[0].reason,
    "folder",
  );
  const batch = await collectDrop(directory(), true);
  assert.deepEqual(batch.files, entries);
  assert.deepEqual(validateFiles(batch.files, { maxFileSize: 1 }).files, [
    entries[1],
  ]);
});

test("a protected descendant blocks parent and mixed selection operations", () => {
  const items = [
    { id: "dir", parent: "root", folder: true },
    { id: "child", parent: "dir" },
    { id: "free", parent: "root" },
  ];
  const checks = permissionChecks(items, (item) =>
    item.id === "child"
      ? { move: false, copy: false, delete: false, rename: false }
      : undefined,
  );
  for (const action of ["move", "copy", "delete"]) {
    assert.ok(checks.canBatch(["free"], action));
    assert.equal(checks.canBatch(["dir"], action), false);
    assert.equal(checks.canBatch(["free", "child"], action), false);
  }
  assert.equal(
    checks.canRestoreSnapshot(
      items.map((x) => (x.id === "child" ? { ...x, name: "old" } : x)),
    ),
    false,
  );
});
