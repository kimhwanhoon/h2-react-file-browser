import { browsers } from "./browser.mjs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

async function audit(engine) {
  const browser = await browsers[engine].launch();
  try {
    const errors = [];
    async function demo(touch = false) {
      const p = await browser.newPage({
        viewport: { width: touch ? 390 : 1366, height: 844 },
        hasTouch: touch,
      });
      p.setDefaultTimeout(5000);
      p.on("pageerror", (err) => errors.push(String(err)));
      p.on("request", (r) => {
        if (/^https?:/.test(r.url())) errors.push(r.url());
      });
      await p.goto(pathToFileURL(resolve("H2-React-File-Browser.html")).href);
      await p.locator(".card").first().waitFor();
      return p;
    }
    const p = await demo(),
      key = (k) => p.keyboard.press(k);
    const button = (name, page = p) =>
      page.getByRole("button", { name, exact: true });
    const cards = p.locator(".card"),
      first = cards.first();
    const name = await first.locator("strong").innerText();
    assert.equal(
      await p.locator("aside [aria-current]").innerText(),
      "All files",
    );
    // Exercise global shortcuts with no focused manager control.
    await key("/");
    await p.locator(".search input:focus").waitFor();
    await p.keyboard.type("Casa");
    assert.equal(await cards.count(), 1);
    await key("Escape");
    // Run before passive React effects can attach late listeners.
    await p.addInitScript(() => {
      const observer = new MutationObserver(() => {
        if (!document.querySelector(".card")) return;
        observer.disconnect();
        document.body.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "/",
            bubbles: true,
            cancelable: true,
          }),
        );
        window.searchOnMount = document.activeElement?.matches(".search input");
      });
      observer.observe(document, { childList: true, subtree: true });
    });
    await p.reload();
    await first.waitFor();
    assert.equal(await p.evaluate(() => window.searchOnMount), true);
    await key("Escape");
    await first.press("Space");
    await p.getByRole("dialog", { name, exact: true }).waitFor();
    await key("Escape");
    await p.locator(".card:focus").waitFor();
    await key("Enter");
    await p.locator(".viewer-bar").waitFor();
    await key("ArrowRight");
    assert.notEqual(
      await p.locator(".viewer-bar [aria-live]").innerText(),
      name,
    );
    await key("Escape");
    await p.locator(".card:focus").waitFor();
    assert.equal(await p.locator(".card:focus strong").innerText(), name);
    await key("Shift+F10");
    await p.getByRole("dialog", { name, exact: true }).waitFor();
    await button("Rename").press("Enter");
    await p.locator("[name=filename]:focus").fill("Changed.jpg");
    await key("Enter");
    assert.match(
      await p.locator(".toast").ariaSnapshot(),
      /status.*Name changed/s,
    );
    await key("Control+z");
    await first.getByText(name, { exact: true }).waitFor();
    await first.press("Control+Space");
    await cards.nth(1).press("Shift+Space");
    assert.match(
      await p.locator(".selection-status").first().ariaSnapshot(),
      /status.*2 selected/s,
    );
    assert.match(
      await p.locator("article").first().ariaSnapshot(),
      /checkbox "Select .*" \[checked\]/,
    );
    if (engine === "chromium") {
      const client = await p.context().newCDPSession(p);
      const { nodes } = await client.send("Accessibility.getFullAXTree");
      assert(
        nodes.some(
          (n) =>
            n.role.value === "checkbox" &&
            n.name?.value === "Select " + name &&
            n.properties.some(
              (p) => p.name === "checked" && p.value.value === "true",
            ),
        ),
      );
      assert(
        nodes.some(
          (n) =>
            n.role.value === "status" &&
            n.properties.some(
              (p) => p.name === "live" && p.value.value === "polite",
            ),
        ),
      );
    }
    await key("Control+k");
    const input = p.getByRole("dialog").getByRole("combobox");
    await input.fill("List view");
    await key("Enter");
    await p.locator(".row-name").first().waitFor();
    assert.equal(
      await p
        .getByRole("checkbox", { name: "Select all", exact: true })
        .getAttribute("aria-checked"),
      "mixed",
    );
    await button("Organize").press("Enter");
    await p
      .locator(".targets .folder-card")
      .filter({ hasText: "Campaigns" })
      .locator("button")
      .first()
      .press("Enter");
    assert.equal(await p.locator(".row-name").count(), 7);
    await button("Undo").press("Enter");
    assert.equal(await p.locator(".row-name").count(), 9);
    const mobile = await demo(true);
    await mobile.locator(".card").first().tap();
    const title = mobile.locator(".viewer-bar strong");
    await title.waitFor();
    await button("Next file", mobile).tap();
    assert.notEqual(await title.innerText(), name);
    await button("Back to library", mobile).tap();
    await mobile.locator("article .check").first().tap();
    await mobile.locator(".language select").selectOption("ko");
    assert.match(
      await mobile.locator(".selection-status").first().ariaSnapshot(),
      /1개 선택/,
    );
    assert.equal(await mobile.locator("html").getAttribute("lang"), "ko");
    await button("목록", mobile).tap();
    await mobile.locator(".row-name").first().waitFor();
    assert(
      await mobile.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
    console.log(
      engine,
      browser.version(),
      "keyboard, accessibility semantics and touch passed",
    );
  } finally {
    await browser.close();
  }
}
const results = await Promise.allSettled(
  ["chromium", "firefox", "webkit"].map(audit),
);
for (const [i, result] of results.entries())
  if (result.status === "rejected") {
    console.error(i, result.reason);
    process.exitCode = 1;
  }
