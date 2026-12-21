import { build } from "esbuild";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const outdir = resolve("dist/site");
mkdirSync(outdir, { recursive: true });
const text = (name) => readFileSync(name, "utf8");
const { version } = JSON.parse(text("packages/react/package.json"));
const arch = text("ARCHITECTURE.md")
  .split("## Host integration")[1]
  .split("## Data and commands")[0];
const api = arch.split("\n").flatMap((line, index) => {
  const cells = /^\| (.+?) \| (.+) \|$/.exec(line);
  return cells?.[1].startsWith("`")
    ? [{ id: "prop-" + index, name: cells[1], description: cells[2] }]
    : [];
});
if (api.length < 20) throw Error("Incomplete API reference");
const data = {
  version,
  api,
  changelog: text("CHANGELOG.md").replace(/^# Changelog\s*/, ""),
  migration: text("docs/MIGRATION-v2.md").replace(/^# [^\n]+\s*/, ""),
};
await build({
  entryPoints: { site: "apps/docs/main.tsx" },
  outdir,
  bundle: true,
  minify: true,
  format: "esm",
  jsx: "automatic",
  target: "es2022",
  assetNames: "assets/[name]-[hash]",
  define: {
    __H2_DOCS__: JSON.stringify(data),
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  loader: { ".jpg": "file", ".woff2": "file", ".svg": "file" },
});
copyFileSync("packages/react/assets/h2.svg", resolve(outdir, "logo.svg"));
writeFileSync(resolve(outdir, ".nojekyll"), "");
writeFileSync(
  resolve(outdir, "index.html"),
  `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Official H2 React File Browser documentation, live examples and React API reference.">
  <meta name="theme-color" content="#f5f7fb">
  <title>H2 React File Browser documentation</title>
  <link rel="icon" href="./logo.svg" type="image/svg+xml">
  <link rel="stylesheet" href="./site.css">
</head>
<body>
  <div id="root"></div>
  <noscript><a href="https://github.com/kimhwanhoon/h2-react-file-browser#readme">Read the documentation on GitHub</a></noscript>
  <script type="module" src="./site.js"></script>
</body>
</html>
`,
);
console.log("Built documentation for v" + version + " in " + outdir);
