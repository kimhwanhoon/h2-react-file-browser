import { browsers } from "./browser.mjs";
import { settled } from "./scenario.mjs";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const browser = await browsers.chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 840 },
  });
  page.setDefaultTimeout(5000);
  const requests = [];
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(resolve("dist/H2-Examples.html")).href);
  const fixture = page.getByLabel("Simulate progress");
  await fixture.check();
  const panel = page.locator(".progress-panel");
  assert.equal(await panel.locator("li").count(), 10);
  const ids = await panel
    .locator(".progress-error")
    .evaluateAll((nodes) =>
      nodes.map((el) => el.parentElement.querySelector("strong").textContent),
    );
  assert.deepEqual(ids, ["Shot list.md", "Handoff.md"]);
  await page.getByRole("button", { name: "Retry failed" }).click();
  assert.equal(
    await page.locator("output").innerText(),
    "Retry · note2, note3",
  );
  assert.equal(await panel.locator(".progress-error").count(), 0);
  await page.getByRole("button", { name: "Cancel Highlands.jpg" }).click();
  assert.equal(await page.locator("output").innerText(), "Cancel · photo0");
  await page.getByText("한국어", { exact: true }).click();
  await panel.getByText("취소됨").waitFor();
  await page.getByLabel("진행률 예제").uncheck();
  await settled(page);
  assert.equal(await panel.count(), 0);
  assert.deepEqual(requests, []);
  console.log(
    "10 files, 2 retries, 1 cancellation, localization and cleanup passed offline",
  );
} finally {
  await browser.close();
}
