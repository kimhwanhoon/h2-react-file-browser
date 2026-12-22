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
test("previews common text files and text MIME types as source", () => {
  for (const name of (
    "a.md a.markdown a.mdx a.txt a.text a.tex a.log a.srt a.vtt a.diff a.patch " +
    "a.csv a.tsv a.json a.jsonl a.ndjson a.json5 a.yaml a.toml a.graphql a.proto " +
    "a.ini a.conf a.cfg .env a.env a.properties .gitignore .editorconfig " +
    "README LICENSE Dockerfile Makefile a.less a.sass a.vue a.svelte a.astro " +
    "a.php a.kt a.swift a.cs a.hpp a.cc a.lua a.r a.dart a.scala " +
    "a.bash a.zsh a.ps1 a.bat a.tf a.gradle"
  ).split(" "))
    assert.equal(previewKind({ name }), "code", name);
  for (const mime of [
    "application/json",
    "application/xml",
    "application/yaml",
    "application/ld+json",
    "image/svg+xml",
    "application/json; charset=utf-8",
  ])
    assert.equal(previewKind({ name: "x", mime }), "code", mime);
  for (const name of ["a.docx", "a.xlsx", "a.zip", "a.heic", "myreadme", "notes"])
    assert.equal(previewKind({ name }), undefined, name);
  assert.equal(previewKind({ name: "a.png", mime: "text/plain" }), "image");
  assert.equal(
    previewKind({
      name: "x",
      mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }),
    undefined,
  );
});
test("preview limits count UTF-8 bytes and apply before renderer selection", () => {
  for (const [kind, size] of Object.entries(previewLimits)) {
    assert.equal(tooLarge({ size }, kind), false);
    assert.equal(tooLarge({ size: size + 1 }, kind), true);
  }
  assert.equal(tooLarge({ body: "한".repeat(400000) }, "code"), true);
});
