import assert from "node:assert/strict";
import { browsers, fixture } from "./browser.mjs";
import { settled } from "./scenario.mjs";

const mount = await fixture(`
const entries = [
  { id: "1", name: "Notes.txt", parent: "root", date: 2, body: "Welcome" },
  { id: "2", name: "Draft.txt", parent: "root", date: 1, body: "Draft" },
];
const logo = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Ccircle cx='10' cy='10' r='8'/%3E%3C/svg%3E";
const brands = {
  none: false,
  logo: { logo },
  name: { name: "My Drive" },
  both: { logo:<img src={logo} alt="Studio" />, name:"Studio Drive" },
  text: {logo:null,name:"Long workspace name ".repeat(10)},
  custom: <button type="button">Workspace</button>,
};
function Demo(){
  const [brand,setBrand]=useState("none");
  const [hide,setHide]=useState("");
  return <>
    <select aria-label="Brand" value={brand} onChange={e=>setBrand(e.target.value)}>
      {Object.keys(brands).map(k=><option key={k}>{k}</option>)}
    </select>
    <select aria-label="Hide" value={hide} onChange={e=>setHide(e.target.value)}>
      {["","search","appearance","language","organize","all"].map(k=><option key={k}>{k}</option>)}
    </select>
    <section>
      <FileBrowser initialFiles={entries} height={390} allowFullscreen branding={brands[brand]}
        header={hide==="all" ? false : hide ? {[hide]:false} : undefined} />
    </section>
    <FileBrowser initialFiles={entries} height={320} locale="ko" readOnly />
  </>;
}
root.render(<Demo/>);
`);

for (const engine of ["chromium", "webkit", "firefox"]) {
  const browser = await browsers[engine].launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1366, height: 900 },
    });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await mount(page);
    await page.evaluate(() => document.fonts.ready);
    const panel = page.locator("section > .h2fb").first();
    const other = page.locator(".h2fb").last();
    const brand = (value) =>
      page.getByLabel("Brand", { exact: true }).selectOption(value);
    const hide = (value) =>
      page.getByLabel("Hide", { exact: true }).selectOption(value);
    const has = async (selector, count = 1) =>
      assert.equal(
        await panel.locator(selector).count(),
        count,
        engine + " " + selector,
      );
    const width = (w) =>
      panel.evaluate(
        (el, size) => (el.parentElement.style.width = size + "px"),
        w,
      );
    await has(".logo,.product-name", 0);
    assert.equal(
      await other.locator(".product-name").textContent(),
      "React File Browser",
    );
    await brand("logo");
    await has(".brand-logo img");
    await has(".logo", 0);
    assert.equal(
      await panel.locator(".product-name").textContent(),
      "React File Browser",
    );
    await brand("name");
    await has('.logo[aria-label="H2"]');
    assert.equal(
      await panel.locator(".product-name").textContent(),
      "My Drive",
    );
    for (const kind of ["both", "text", "custom"]) {
      await brand(kind);
      await has(".logo", 0);
      for (const w of [1200, 1000, 741, 390, 320]) {
        await width(w);
        assert(
          await panel
            .locator("header")
            .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
          engine + " " + kind + " " + w,
        );
      }
    }
    await panel.locator(".custom-brand button").press("/");
    await has(".search input:focus", 0);
    await width(1200);
    await brand("both");
    await has('.brand-logo img[alt="Studio"]');
    await panel.locator(".search input").fill("Notes");
    await has(".card");
    await hide("search");
    await has(".card", 2);
    await has(".search", 0);
    await panel.locator(".card").first().press("Control+k");
    await panel.locator(".command-list").waitFor();
    assert.doesNotMatch(
      await panel.locator(".command-list").innerText(),
      /Search files/,
    );
    await page.keyboard.press("Escape");
    await hide("language");
    await has(".language", 0);
    assert.equal(await panel.locator(".search input").inputValue(), "");
    await hide("appearance");
    await has('button[aria-label="Appearance"]', 0);
    await has(".language");
    await panel
      .getByRole("button", { name: "Organize", exact: true })
      .press("Enter");
    await panel.locator(".desk").waitFor();
    await hide("organize");
    await panel.locator(".library").waitFor();
    await has(".tools .outline", 0);
    await hide("all");
    await has("header", 0);
    await width(320);
    await panel.locator(".folder-menu").press("Enter");
    await panel.locator("aside.shown").waitFor();
    await page.keyboard.press("Escape");
    await panel.locator(".card").first().press("Control+k");
    await settled(page);
    await panel.locator(".command-list").waitFor();
    assert.doesNotMatch(
      await panel.locator(".command-list").innerText(),
      /Organize|Appearance|Search files/,
    );
    await page.keyboard.press("Escape");
    await hide("");
    await panel.locator(".brand-logo").waitFor();
    assert.equal(await other.locator("header").count(), 1);
    assert.equal(await other.locator(".tools .outline,.language").count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      engine,
      "branding, header options, dynamic changes and drawer passed",
    );
  } finally {
    await browser.close();
  }
}
