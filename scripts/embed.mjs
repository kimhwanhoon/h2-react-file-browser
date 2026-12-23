import assert from "node:assert/strict";
import { browsers, fixture } from "./browser.mjs";
import { settled } from "./scenario.mjs";

const mount = await fixture(`
const entries = [
  { id: "art", name: "Artwork", folder: true, parent: "root", date: 1 },
  { id: "1", name: "Notes.txt", parent: "root", date: 2, body: "Welcome" },
  { id: "2", name: "Notes 2.txt", parent: "root", date: 1, body: "Again" },
];
root.render(<>
  <input aria-label="Host" />
  <section style={{width:320}}>
    <FileBrowser compact height={360} allowFullscreen branding={{name:"My Drive"}} initialFiles={entries} />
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
    page.setDefaultTimeout(15000);
    await mount(page);
    await page.evaluate(() => document.fonts.ready);
    // Verify hit targets directly even where headless WebKit throttles frames.
    async function activate(control) {
      await control.waitFor();
      const hit = await control.evaluate((el) => {
        const { left, top, width, height } = el.getBoundingClientRect();
        return el.contains(
          document.elementFromPoint(left + width / 2, top + height / 2),
        );
      });
      assert(hit, engine + " control is obscured");
      if (engine === "webkit") await control.press("Enter");
      else await control.click();
    }
    const panel = page.locator(".h2fb").first();
    const other = page.locator(".h2fb").last();
    const search = panel.locator(".search input");
    const button = (name) => panel.getByRole("button", { name, exact: true });
    assert.equal((await panel.boundingBox()).height, 360);
    assert.equal((await other.boundingBox()).height, 200);
    assert.equal(await panel.locator(".product-name").count(), 0);
    assert.equal(
      await other.getByRole("button", { name: "전체 화면 보기" }).count(),
      0,
    );
    for (const width of [960, 660, 600, 390, 320]) {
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
    assert.equal((await panel.boundingBox()).width, 320);
    await activate(panel.locator(".brand button"));
    await panel.locator("aside.shown").waitFor();
    await activate(panel.locator("aside nav button").first());
    await search.fill("Notes");
    await other.locator(".card").first().press("Enter");
    await page.locator(".viewer-bar").waitFor();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Escape");
    await other.locator('[data-entry="1"] .card:focus').waitFor();
    await panel.locator(".card").first().press("Enter");
    await settled(page);
    await page.locator(".viewer-bar").waitFor();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Escape");
    await panel.locator('[data-entry="1"] .card:focus').waitFor();
    if (await page.evaluate(() => document.fullscreenEnabled)) {
      await activate(button("Enter fullscreen"));
      await button("Exit fullscreen").waitFor();
      assert.equal(
        await panel.locator(".product-name").textContent(),
        "My Drive",
      );
      assert(
        await panel.evaluate((node) => document.fullscreenElement === node),
      );
      await activate(button("Exit fullscreen"));
      await panel.locator("header").waitFor();
      await button("Enter fullscreen").waitFor();
      assert.equal((await panel.boundingBox()).height, 360);
      assert.equal(await search.inputValue(), "Notes");
      assert.equal(await other.locator(".search input").inputValue(), "");
      assert.equal(await panel.locator(".product-name").count(), 0);
      await activate(button("Enter fullscreen"));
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
