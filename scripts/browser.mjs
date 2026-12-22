import { build } from "esbuild";
import { createRequire } from "node:module";
import { resolve } from "node:path";
// Keep browser tooling outside the shipped library and its runtime dependencies.
const require = createRequire(
  resolve(process.env.H2_BROWSER_TOOLS || ".", "package.json"),
);
export const browsers = require("playwright");

export async function fixture(code, dev = false) {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: resolve("apps/playground"),
      loader: "tsx",
      contents: `
 import {createRoot} from "react-dom/client";
 import {StrictMode, useState} from "react";
 import {FileBrowser} from "h2-react-file-browser";
 import "h2-react-file-browser/style.css";
 const root=createRoot(document.getElementById("root"));
 ${code}`,
    },
    write: false,
    bundle: true,
    jsx: "automatic",
    minify: !dev,
    define: {
      "process.env.NODE_ENV": JSON.stringify(
        dev ? "development" : "production",
      ),
    },
    outdir: "dist",
    loader: { ".woff2": "dataurl", ".svg": "dataurl" },
  });
  return async (page) => {
    await page.setContent('<style>body{margin:0}</style><div id="root"></div>');
    await page.addStyleTag({
      content: outputFiles.find((f) => f.path.endsWith(".css")).text,
    });
    await page.addScriptTag({
      content: outputFiles.find((f) => f.path.endsWith(".js")).text,
    });
    await page.waitForSelector(".h2fb", { timeout: 60000 });
  };
}
