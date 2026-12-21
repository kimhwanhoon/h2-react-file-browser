import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createServer } from "node:net";
import { browsers } from "./browser.mjs";
import { build } from "esbuild";

const mode = process.argv[2] ?? "next";
const consumer = process.argv[3] ?? "candidate";
const manifest = JSON.parse(
  readFileSync("packages/react/package.json", "utf8"),
);
const { name, version } = manifest;
const dependency =
  consumer === "registry"
    ? name + "@" + version
    : resolve("dist/packages", name + "-" + version + ".tgz");
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };

async function availablePort() {
  const server = createServer();
  await new Promise((ok, fail) =>
    server.once("error", fail).listen(0, "127.0.0.1", ok),
  );
  const port = server.address().port;
  await new Promise((ok) => server.close(ok));
  return port;
}

async function next() {
  const folder = mkdtempSync(join(tmpdir(), "h2-next-host-"));
  cpSync(resolve("examples/next-app"), folder, {
    recursive: true,
    filter: (path) =>
      !["node_modules", ".next", "package-lock.json"].includes(
        path.split("/").at(-1),
      ),
  });
  const npm = (...args) =>
    execFileSync("npm", args, { cwd: folder, env, stdio: "inherit" });
  npm("install", "--no-audit", "--no-fund", "--ignore-scripts", dependency);
  npm("run", "build");
  const port = await availablePort();
  const url = "http://127.0.0.1:" + port;
  const server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      String(port),
    ],
    {
      cwd: folder,
      env,
      stdio: "inherit",
    },
  );
  try {
    let ready = false;
    for (let i = 0; i < 60; i++) {
      if (server.exitCode !== null) throw Error("Next.js server exited");
      try {
        ready = (await fetch(url)).ok;
      } catch {}
      if (ready) break;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    assert(ready, "Next.js server did not start");
    const browser = await browsers.chromium.launch();
    try {
      const serverOnly = await browser.newPage({ javaScriptEnabled: false });
      await serverOnly.goto(url);
      await serverOnly
        .getByRole("heading", { name: "All files", exact: true })
        .waitFor();
      const panel = serverOnly.locator(".h2fb");
      assert.equal(
        await panel.evaluate((el) => getComputedStyle(el).height),
        "460px",
      );
      await serverOnly.close();
      const page = await browser.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      await page.goto(url);
      await page
        .locator("main .folder-card")
        .getByRole("button", { name: /^Archive/ })
        .click();
      await page
        .locator(".row-name")
        .getByText("Notes.txt", { exact: true })
        .waitFor();
      await page
        .locator(".row-name")
        .getByText("Notes.txt", { exact: true })
        .click();
      await page.getByText("A local example", { exact: true }).waitFor();
      await page.goto(url + "/attachment-form");
      await page.getByRole("button", { name: "Save article" }).click();
      await page
        .getByRole("alert")
        .getByText("Select at least one image.")
        .waitFor();
      assert.equal(
        await page
          .getByRole("textbox", { name: "Search files" })
          .evaluate((el) => el === document.activeElement),
        true,
      );
      await page.locator('[data-entry="cover"] .card').click();
      await page.getByRole("button", { name: "Select", exact: true }).click();
      await page.getByText("Changes pending", { exact: true }).waitFor();
      await page
        .getByRole("alert")
        .filter({ hasText: "Select at least one image." })
        .waitFor({ state: "detached" });
      assert.equal(
        await page.getByText("Saved IDs: cover", { exact: true }).count(),
        0,
      );
      await page.locator('[data-entry="banner"] .card').click();
      await page.getByRole("button", { name: "Cancel", exact: true }).click();
      await page.getByRole("button", { name: "Save article" }).click();
      await page.getByText("Saved IDs: cover", { exact: true }).waitFor();
      await page.getByRole("button", { name: "Reset attachments" }).click();
      await page
        .getByText("No confirmed attachments", { exact: true })
        .waitFor();
      await page.getByText("No changes", { exact: true }).waitFor();
      assert.equal(await page.locator(".check[aria-checked=true]").count(), 0);
      assert.equal(
        await page.locator('[data-entry="notes"] .check').isDisabled(),
        true,
      );
      assert.deepEqual(errors, []);
      console.log(
        "React Hook Form picker validation, focus, cancellation, submission and reset passed",
      );
      console.log(
        "Independent Next.js production build, SSR CSS, hydration, navigation and preview passed",
        version,
      );
    } finally {
      await browser.close();
    }
  } finally {
    server.kill();
  }
}

async function react18() {
  const folder = mkdtempSync(join(tmpdir(), "h2-react18-host-"));
  writeFileSync(
    join(folder, "package.json"),
    JSON.stringify({ private: true, type: "module" }),
  );
  // Deliberately bypass the peer guard only in this isolated compatibility probe.
  execFileSync(
    "npm",
    [
      "install",
      "--legacy-peer-deps",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      dependency,
      "react@18.3.1",
      "react-dom@18.3.1",
    ],
    { cwd: folder, env, stdio: "inherit" },
  );
  const installed = JSON.parse(
    readFileSync(join(folder, "node_modules", name, "package.json"), "utf8"),
  );
  assert.deepEqual(installed.peerDependencies, { react: "^19.0.0" });
  const bundle = await build({
    stdin: {
      resolveDir: folder,
      loader: "tsx",
      contents: `
import {createRef,useState,version} from "react";
import {createRoot} from "react-dom/client";
import {FileBrowser} from "h2-react-file-browser";
const ref=createRef();
window.probe=()=>({version,ref:typeof ref.current?.navigateTo,inert:document.querySelector(".h2fb")?.inert});
function App(){const [disabled,set]=useState(false);return <><button onClick={()=>set(true)}>Disable panel</button>
<FileBrowser ref={ref} disabled={disabled} initialFiles={[{id:"f",parent:"root",name:"Notes.txt",date:1}]} height={440}/></>;}
createRoot(document.querySelector("main")).render(<App/>);
`,
    },
    write: false,
    bundle: true,
    jsx: "automatic",
    platform: "browser",
    define: { "process.env.NODE_ENV": JSON.stringify("development") },
  });
  const browser = await browsers.chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent("<main></main>");
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.getByText("Notes.txt", { exact: true }).waitFor();
    assert.deepEqual(await page.evaluate(() => window.probe()), {
      version: "18.3.1",
      ref: "undefined",
      inert: false,
    });
    await page.getByRole("button", { name: "Disable panel" }).click();
    const panel = page.locator('.h2fb[aria-disabled="true"]');
    await panel.waitFor();
    assert.equal(await panel.evaluate((el) => el.inert), false);
    console.log(
      "React 18.3.1 mounts basic markup, but loses the imperative ref and disabled inert behavior. React 19 peer range stays in place.",
    );
  } finally {
    await browser.close();
  }
}

if (mode === "next") await next();
else if (mode === "react18") await react18();
else throw Error("Unknown host check: " + mode);
