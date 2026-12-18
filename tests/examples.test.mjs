import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

// Exercise the actual consumer entry points and local fixtures with React's
// static renderer. No DOM, storage service or browser permissions required.
test("offline example panels render distinct controls in both languages", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "h2fb-examples-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const outfile = join(dir, "examples.cjs");
  await build({
    stdin: {
      resolveDir: resolve("apps/playground"),
      loader: "tsx",
      contents: `
 import {renderToStaticMarkup} from "react-dom/server";
 import {Standalone,Controlled} from "./examplePanels";
 export function render(language){
 return [Standalone,Controlled].map(Panel=>renderToStaticMarkup(<Panel language={language}/>));
 }`,
    },
    bundle: true,
    platform: "node",
    jsx: "automatic",
    loader: { ".jpg": "dataurl" },
    outfile,
  });
  const { default: panels } = await import(pathToFileURL(outfile).href);
  for (const [language, label] of [
    ["en", "Inspect selection"],
    ["ko", "선택 항목 확인"],
  ]) {
    const [standalone, controlled] = panels.render(language);
    assert.ok(standalone.includes('class="grid"'));
    assert.ok(!standalone.includes(label));
    assert.ok(controlled.includes('class="rows"'));
    assert.ok(controlled.includes(label));
    for (const html of [standalone, controlled]) {
      assert.ok(html.includes('lang="' + language + '"'));
      assert.ok(html.includes("Highlands.jpg"));
      assert.match(html, /aria-label="H2"/);
      assert.match(html, /React File Browser/);
      assert.doesNotMatch(html, /(?:src|href)="https?:/);
    }
  }
});
