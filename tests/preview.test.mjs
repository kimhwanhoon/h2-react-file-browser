import test from "node:test";
import assert from "node:assert/strict";
import {
  previewKind,
  tooLarge,
  previewLimits,
} from "../packages/core/index.ts";
test("recognizes media and document types, keeping markup inert", () => {
  for (const [name, kind] of [
    ["Demo.PDF", "pdf"],
    ["clip.webm", "video"],
    ["note.M4A", "audio"],
    ["mod.tsx", "code"],
    ["page.html", "code"],
    ["art.svg", "code"],
    ["image.png", "image"],
    ["data.zip", undefined],
  ])
    assert.equal(previewKind({ name }), kind);
  assert.equal(previewKind({ name: "song", mime: "audio/ogg" }), "audio");
  assert.equal(previewKind({ name: "folder.pdf", folder: true }), undefined);
});
test("preview limits count UTF-8 bytes and apply before renderer selection", () => {
  for (const [kind, size] of Object.entries(previewLimits)) {
    assert.equal(tooLarge({ size }, kind), false);
    assert.equal(tooLarge({ size: size + 1 }, kind), true);
  }
  assert.equal(tooLarge({ body: "한".repeat(400000) }, "code"), true);
});
