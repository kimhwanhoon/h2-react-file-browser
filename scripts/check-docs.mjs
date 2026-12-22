import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { extname, resolve, sep } from "node:path";
import { browsers } from "./browser.mjs";

const mount = "/h2-react-file-browser/";
const root = resolve("dist/site");
let site = process.env.H2_DOCS_URL;
let server;
if (!site) {
  const mime = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".jpg": "image/jpeg",
    ".woff2": "font/woff2",
    ".svg": "image/svg+xml",
  };
  server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://127.0.0.1");
      assert(url.pathname.startsWith(mount));
      const path = resolve(
        root,
        decodeURIComponent(url.pathname.slice(mount.length)) || "index.html",
      );
      assert(path.startsWith(root + sep));
      const body = await readFile(path);
      res.setHeader(
        "Content-Type",
        mime[extname(path)] ?? "application/octet-stream",
      );
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((ok, fail) =>
    server.once("error", fail).listen(0, "127.0.0.1", ok),
  );
  site = "http://127.0.0.1:" + server.address().port + mount;
}
const version = JSON.parse(
  readFileSync("packages/react/package.json", "utf8"),
).version;
const engines = process.env.H2_TEST_ENGINE
  ? [process.env.H2_TEST_ENGINE]
  : ["chromium", "firefox", "webkit"];
try {
  for (const engine of engines) {
    const browser = await browsers[engine].launch();
    try {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 910 },
      });
      const page = await context.newPage();
      await page.addInitScript(() => {
        Object.defineProperty(navigator, "clipboard", {
          value: {
            writeText: async (value) => {
              window.copiedDocumentation = value;
            },
          },
        });
      });
      const errors = [];
      page.setDefaultTimeout(7500);
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("response", (response) => {
        if (response.status() >= 400)
          errors.push(response.status() + " " + response.url());
      });
      await page.goto(site);
      await page
        .getByRole("heading", { name: "A file browser for your React app" })
        .waitFor();
      const start = page.getByRole("link", {
        name: "Get started",
        exact: true,
      });
      const startColor = () =>
        start.evaluate((link) => getComputedStyle(link).color);
      assert.equal(
        await startColor(),
        "rgb(255, 255, 255)",
        "Primary link text color",
      );
      await start.hover();
      assert.equal(
        await startColor(),
        "rgb(255, 255, 255)",
        "Hovered primary link text color",
      );
      await page.mouse.move(0, 0);
      const demo = page.getByRole("region", {
        name: "Interactive file browser example",
      });
      await demo.locator(".card img").first().waitFor();
      await page.waitForFunction(
        () => document.querySelector(".hero-demo img")?.naturalWidth > 0,
      );
      if (process.env.H2_DOCS_SHOT) {
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: process.env.H2_DOCS_SHOT,
          type: "jpeg",
          quality: 86,
          animations: "disabled",
          fullPage: true,
        });
      }
      const docs = page.getByRole("navigation", { name: "Documentation" });
      await start.click();
      await page.getByRole("heading", { name: "Install and embed" }).waitFor();
      await page
        .getByText("npm install h2-react-file-browser@" + version, {
          exact: true,
        })
        .waitFor();
      await page
        .getByRole("searchbox", { name: "Search documentation" })
        .fill("savedSearches");
      await page.locator(".search-results a").first().click();
      await page.getByRole("heading", { name: "Component API" }).waitFor();
      assert.match(new URL(page.url()).hash, /^#api\/prop-/);
      await page
        .locator(".api-list > div[aria-current=location]")
        .getByText("savedSearches")
        .waitFor();
      await docs.getByRole("link", { name: "Examples", exact: true }).click();
      await page.locator(".example-cards .h2fb").nth(2).waitFor();
      assert.equal(await page.locator(".example-cards .h2fb").count(), 3);
      const integration = page.getByRole("region", {
        name: "Host-controlled file browser",
      });
      await integration
        .getByRole("button", { name: "Actions for Design", exact: true })
        .click();
      await integration
        .getByRole("button", { name: "Use folder as source" })
        .click();
      await integration
        .getByText("Source folder: Design", { exact: true })
        .waitFor();
      await integration
        .getByRole("checkbox", { name: "Dark host theme" })
        .check();
      await integration.locator(".h2fb[data-theme=dark]").waitFor();
      await integration
        .getByRole("checkbox", { name: "Read-only source" })
        .uncheck();
      await integration
        .getByRole("button", {
          name: "Actions for Project brief.txt",
          exact: true,
        })
        .click();
      await integration
        .getByRole("button", { name: "Delete permanently", exact: true })
        .click();
      const confirmation = integration.getByRole("dialog", {
        name: "Delete permanently",
      });
      await confirmation
        .getByRole("button", { name: "Delete permanently", exact: true })
        .click();
      await integration
        .locator('[data-entry="brief"][data-delete-pending]')
        .waitFor();
      await integration
        .getByText("Deleting 1 item…", { exact: true })
        .waitFor();
      await integration.getByText("Deleted: brief", { exact: true }).waitFor();
      await integration
        .getByRole("button", { name: "Restore sample files" })
        .click();
      await integration
        .getByRole("button", {
          name: "Actions for Project brief.txt",
          exact: true,
        })
        .waitFor();
      await docs.getByRole("link", { name: "Playground", exact: true }).click();
      const playground = page.getByRole("region", {
        name: "Playground preview",
      });
      await playground.locator(".h2fb[data-compact=true]").waitFor();
      await page
        .getByRole("button", { name: "Read-only", exact: true })
        .click();
      await playground.locator(".read-only").waitFor();
      await page.getByRole("button", { name: "RTL", exact: true }).click();
      await playground.locator(".h2fb[dir=rtl][lang=ar]").waitFor();
      await page
        .getByRole("button", { name: "Copy Playground JSX", exact: true })
        .click();
      const code = await page.evaluate(() => window.copiedDocumentation);
      assert.match(code, /direction="rtl"/);
      assert.match(code, /import ar from "h2-react-file-browser\/locales\/ar"/);
      assert.match(code, /export default function App\(\)/);
      await docs
        .getByRole("link", { name: "Theme builder", exact: true })
        .click();
      const light = page.getByRole("region", { name: "Light preview" });
      const dark = page.getByRole("region", { name: "Dark preview" });
      await light
        .locator(".h2fb[data-theme=light][data-compact=true]")
        .waitFor();
      await dark.locator(".h2fb[data-theme=dark][data-compact=true]").waitFor();
      for (const preview of [light, dark]) {
        const palette = () =>
          preview.locator(".h2fb").evaluate((root) => {
            const style = getComputedStyle(root);
            return [
              "bg",
              "ink",
              "muted",
              "line",
              "tint",
              "hover",
              "accent",
              "light",
              "on-accent",
            ].map((name) => style.getPropertyValue("--" + name));
          });
        const library = await palette();
        await preview
          .getByRole("button", { name: "Organize", exact: true })
          .click();
        await preview.locator(".h2fb-organize").waitFor();
        assert.deepEqual(await palette(), library, "Organize keeps the theme");
        await preview
          .getByRole("button", { name: "Done", exact: true })
          .click();
      }
      await page.getByLabel("Theme preset").selectOption("corporate");
      await page.getByLabel("Hex color").fill("#8a4180");
      for (const preview of [light, dark]) {
        assert.equal(
          await preview
            .locator(".h2fb")
            .evaluate((root) => root.style.getPropertyValue("--theme-fill")),
          "#8a4180",
        );
      }
      await page.getByLabel("Hex color").fill("#8a4");
      await page
        .getByRole("alert")
        .getByText("Enter a six-digit hex color", { exact: false })
        .waitFor();
      await page.getByRole("button", { name: "Copy Theme JSX" }).click();
      const themeCode = await page.evaluate(() => window.copiedDocumentation);
      assert.match(themeCode, /preset: "corporate", primaryColor: "#8a4180"/);
      await docs.getByRole("link", { name: "Migration", exact: true }).click();
      await page
        .getByRole("heading", { name: "Migrate from v1.9 to v2" })
        .waitFor();
      await page
        .getByText("experimentalPlugins", { exact: true })
        .first()
        .waitFor();
      await page
        .getByText("npm install h2-react-file-browser@1.9.0", { exact: true })
        .waitFor();
      assert.match(
        await page.locator(".notes pre").nth(1).textContent(),
        /plugins=\{\[plugin\]\}/,
      );
      await docs.getByRole("link", { name: "Changelog", exact: true }).click();
      await page
        .locator(".notes")
        .getByRole("heading", { name: version, exact: true })
        .waitFor();
      await page.setViewportSize({ width: 390, height: 844 });
      await docs.getByRole("link", { name: "Overview", exact: true }).click();
      await page
        .getByRole("heading", { name: "A file browser for your React app" })
        .waitFor();
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
        true,
      );
      assert.equal(
        await startColor(),
        "rgb(255, 255, 255)",
        "Mobile primary link text color",
      );
      assert.deepEqual(errors, []);
      console.log(
        engine,
        "documentation navigation, search, project subpath, interactive examples and responsive layout passed",
      );
    } finally {
      await browser.close();
    }
  }
} finally {
  if (server) await new Promise((ok) => server.close(ok));
}
