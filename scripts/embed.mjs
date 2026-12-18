import assert from "node:assert/strict";
import { browsers, fixture } from "./browser.mjs";

const mount = await fixture(`
const entries = [
  { id: "art", name: "Artwork", folder: true, parent: "root", date: 1 },
  { id: "1", name: "Notes.txt", parent: "root", date: 2, body: "Welcome" },
  { id: "2", name: "Notes 2.txt", parent: "root", date: 1, body: "Again" },
];
root.render(<>
  <input aria-label="Host" />
  <section style={{width:320}}>
    <FileBrowser compact height={360} allowFullscreen initialFiles={entries} />
  </section>
  <FileBrowser height="25vh" locale="ko" initialFiles={entries} readOnly />
</>);
`);

for (const engine of ["chromium", "webkit", "firefox"]) {
  const browser = await browsers[engine].launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    page.setDefaultTimeout(5000);
    await mount(page);
    const panel = page.locator(".h2fb").first();
    const other = page.locator(".h2fb").last();
    const search = panel.locator(".search input");
    const button = (name) => panel.getByRole("button", { name, exact: true });
    assert.equal((await panel.boundingBox()).height, 360);
    assert.equal((await other.boundingBox()).height, 200);
    assert.equal(
      await other.getByRole("button", { name: "전체 화면 보기" }).count(),
      0,
    );
    for (const width of [320, 390, 600, 660, 960]) {
      await panel.evaluate(
        (node, w) => (node.parentElement.style.width = w + "px"),
        width,
      );
      const overflow = await panel.evaluate((node) =>
        [
          ...node.querySelectorAll(
            "header, main, .file-head, .tools, .search-group",
          ),
        ]
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => [
            el.className || el.tagName,
            el.scrollWidth,
            el.clientWidth,
          ]),
      );
      assert.deepEqual(
        overflow,
        [],
        engine + " " + width + "px " + JSON.stringify(overflow),
      );
    }
    await panel.evaluate((node) => (node.parentElement.style.width = "320px"));
    await panel.locator(".brand button").click();
    await panel.locator("aside.shown").waitFor();
    await panel.locator("aside nav button").first().click();
    await search.fill("Notes");
    await other.locator(".card").first().press("Enter");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Escape");
    await other.locator('[data-entry="1"] .card:focus').waitFor();
    await panel.locator(".card").first().press("Enter");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Escape");
    await panel.locator('[data-entry="1"] .card:focus').waitFor();
    if (await page.evaluate(() => document.fullscreenEnabled)) {
      await button("Enter fullscreen").click();
      await button("Exit fullscreen").waitFor();
      assert(
        await panel.evaluate((node) => document.fullscreenElement === node),
      );
      await button("Exit fullscreen").click();
      await panel.locator("header").waitFor();
      await button("Enter fullscreen").waitFor();
      assert.equal((await panel.boundingBox()).height, 360);
      assert.equal(await search.inputValue(), "Notes");
      assert.equal(await other.locator(".search input").inputValue(), "");
      await button("Enter fullscreen").click();
      await button("Exit fullscreen").waitFor();
      await page.evaluate(() => document.exitFullscreen());
      await button("Enter fullscreen").waitFor();
      assert.equal(await search.inputValue(), "Notes");
      console.log(engine, "native fullscreen verified");
    } else assert.equal(await button("Enter fullscreen").count(), 0);
    await page.getByLabel("Host", { exact: true }).fill("/");
    assert.equal(await search.inputValue(), "Notes");
    console.log(engine, "embedded layout and focus passed");
  } finally {
    await browser.close();
  }
}
