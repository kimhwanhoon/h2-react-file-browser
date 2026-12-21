import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build } from "esbuild";
import { browsers } from "./browser.mjs";

const mode = process.argv[2] ?? "candidate";
assert(["candidate", "registry"].includes(mode), "Use candidate or registry");
const { name, version } = JSON.parse(
  readFileSync("packages/react/package.json", "utf8"),
);
const baseline = process.argv[3] ?? "2.1.0";
const upgrade =
  mode === "registry"
    ? name + "@" + version
    : resolve("dist/packages", name + "-" + version + ".tgz");
const folder = mkdtempSync(join(tmpdir(), "h2-upgrade-"));
const source = join(folder, "app.tsx");
const oldHost = `
import { createRoot } from "react-dom/client";
import { FileBrowser, type Entry, type ExperimentalFileBrowserPlugin } from "h2-react-file-browser";
import { useHeadlessFileBrowser } from "h2-react-file-browser/headless";
import "h2-react-file-browser/style.css";

const files: Entry[] = [
  { id: "folder", parent: "root", name: "Design", folder: true, date: 1 },
  { id: "note", parent: "folder", name: "Notes.txt", mime: "text/plain", body: "A draft", date: 2 },
];
const plugin: ExperimentalFileBrowserPlugin = {
  id: "legacy",
  toolbar: () => [{
    id: "verify",
    label: "Verify plugin",
    onSelect: () => {
      document.querySelector("output")!.textContent = "Plugin ran";
    },
  }],
};

function HeadlessSummary() {
  const { state } = useHeadlessFileBrowser({ initialFiles: files });
  return <p>Headless entries: {state.entries.length}</p>;
}
function App() {
  return (
    <>
      <HeadlessSummary />
      <output />
      <FileBrowser files={files} experimentalPlugins={[plugin]} height={440} />
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
`;

function install(...dependencies) {
  execFileSync(
    "npm",
    [
      "install",
      "--no-audit",
      "--no-fund",
      "--ignore-scripts",
      "--registry=https://registry.npmjs.org/",
      ...dependencies,
    ],
    { cwd: folder, stdio: "inherit" },
  );
}

function typecheck(...files) {
  execFileSync(
    process.execPath,
    [
      "node_modules/typescript/bin/tsc",
      "--noEmit",
      "--strict",
      "--target",
      "ES2022",
      "--module",
      "ESNext",
      "--moduleResolution",
      "Bundler",
      "--jsx",
      "react-jsx",
      ...files,
    ],
    { cwd: folder, stdio: "inherit" },
  );
}

function installed() {
  return JSON.parse(
    readFileSync(join(folder, "node_modules", name, "package.json"), "utf8"),
  );
}

async function verifyHost(browser, expectedVersion) {
  const manifest = installed();
  assert.equal(manifest.version, expectedVersion);
  typecheck(source);
  const { outputFiles } = await build({
    entryPoints: [source],
    bundle: true,
    write: false,
    outdir: join(folder, "build"),
    jsx: "automatic",
    loader: { ".woff2": "dataurl", ".svg": "dataurl" },
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
  });

  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await page.setContent('<div id="root"></div>');
    await page.addStyleTag({
      content: outputFiles.find((file) => file.path.endsWith(".css")).text,
    });
    await page.addScriptTag({
      content: outputFiles.find((file) => file.path.endsWith(".js")).text,
    });
    await page.getByText("Headless entries: 1").waitFor();
    await page.getByRole("button", { name: "Verify plugin" }).click();
    await page.getByText("Plugin ran").waitFor();
    await page.locator(".folder-card").getByText("Design").click();
    await page
      .locator('.grid [data-entry="note"]')
      .getByText("Notes.txt", { exact: true })
      .waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "Legacy host compiled, loaded the headless controller, ran its plugin and browsed a folder with",
      expectedVersion,
    );
  } finally {
    await page.close();
  }
  return manifest;
}

try {
  writeFileSync(
    join(folder, "package.json"),
    '{"private":true,"type":"module"}',
  );
  writeFileSync(source, oldHost);
  install(
    name + "@" + baseline,
    "react@19.2.8",
    "react-dom@19.2.8",
    "@types/react@19.2.18",
    "@types/react-dom@19.2.4",
    "typescript@5.9.3",
  );
  const browser = await browsers.chromium.launch();
  try {
    const before = await verifyHost(browser, baseline);
    install(upgrade);
    const after = await verifyHost(browser, version);
    assert.deepEqual(
      Object.keys(after.exports).sort(),
      Object.keys(before.exports).sort(),
    );
    assert.deepEqual(after.peerDependencies, before.peerDependencies);
    const migration = readFileSync("docs/MIGRATION-v2.md", "utf8");
    const example = migration.split("\n```tsx\n")[1]?.split("\n```")[0];
    assert(example, "The migration guide must contain a plugin example");
    const sample = join(folder, "studio.tsx");
    writeFileSync(sample, example);
    typecheck(sample);
    console.log(
      "The " + baseline + " host upgraded to",
      version,
      "with the same exports and peers, and the migration guide example compiled",
    );
  } finally {
    await browser.close();
  }
} finally {
  rmSync(folder, { recursive: true, force: true });
}
