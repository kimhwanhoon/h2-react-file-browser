import { browsers } from "./browser.mjs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await browsers.chromium.launch();
try {
  const ctx = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 430, height: 860 },
    deviceScaleFactor: 1,
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(5000);
  await p.goto(pathToFileURL("dist/H2-Examples.html").href);
  await p.getByRole("button", { name: "Browsing", exact: true }).tap();
  const root = p.locator(".experience-panel .h2fb");
  const card = root.locator('[data-entry="photo0"] .card');
  await card.scrollIntoViewIfNeeded();
  const c = await card.boundingBox();
  const input = await ctx.newCDPSession(p);
  const touch = (type, touchPoints) =>
    input.send("Input.dispatchTouchEvent", { type, touchPoints });
  await touch("touchStart", [
    { x: Math.round(c.x + c.width / 2), y: Math.round(c.y + 20), id: 1 },
  ]);
  await root.getByRole("dialog").waitFor();
  await touch("touchEnd", []);
  await p.waitForTimeout(170);
  assert.equal(await root.getByRole("dialog").isVisible(), true);
  await p.keyboard.press("Escape");
  await card.tap();
  const photo = root.locator(".stage > img");
  await photo.waitFor();
  const b = await photo.boundingBox();
  const x = Math.round(b.x + b.width / 2),
    y = Math.round(b.y + b.height / 2);
  await touch("touchStart", [
    { x: x - 15, y, id: 1 },
    { x: x + 15, y, id: 2 },
  ]);
  await touch("touchMove", [
    { x: x - 30, y, id: 1 },
    { x: x + 30, y, id: 2 },
  ]);
  await touch("touchEnd", []);
  await root
    .getByRole("button", { name: "Reset image zoom", exact: true })
    .waitFor();
  assert.equal(
    (await photo.evaluate((el) => Number(getComputedStyle(el).scale))) > 1,
    true,
  );
  console.log(
    "Chromium mobile device emulation delivered real browser touch events for item long press and image pinch",
  );
} finally {
  await browser.close();
}
