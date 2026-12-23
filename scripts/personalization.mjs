import assert from "node:assert/strict";
import { scenario, settled } from "./scenario.mjs";
await scenario(
  "scoped theme",
  `root.render(<><FileBrowser initialFiles={files} height={390} theme={{primaryColor:"#006649",borderRadius:3,fontFamily:"monospace",density:"compact",iconStyle:"bold"}}/><FileBrowser height={390} initialFiles={files} defaultAppearance={{theme:"dark"}} theme={{dark:{primaryColor:"#ffee77"}}}/></>);`,
  async (page, root, button) => {
    const look = (scope) =>
      scope
        .locator(".primary")
        .first()
        .evaluate((el) => {
          const s = getComputedStyle(el);
          return [s.backgroundColor, s.borderRadius, s.fontFamily];
        });
    assert.deepEqual(await look(root), ["rgb(0, 102, 73)", "3px", "monospace"]);
    assert.equal(
      (await look(page.locator(".h2fb").last()))[0],
      "rgb(255, 238, 119)",
    );
    await root.evaluate((node) =>
      node.style.setProperty("--h2fb-accent", "#334455"),
    );
    await page.waitForFunction(
      () =>
        getComputedStyle(document.querySelector(".h2fb .primary"))
          .backgroundColor === "rgb(51, 68, 85)",
    );
  },
);
await scenario(
  "presets",
  `import {themePresets} from "h2-react-file-browser";
root.render(<div style={{width:420}}>{Object.keys(themePresets).flatMap(name=>["light","dark"].map(theme=><FileBrowser key={name+theme} theme={name} defaultAppearance={{theme}} compact initialFiles={files}/>))}</div>);`,
  async (page, root, button) => {
    const checks = await page.locator(".h2fb").evaluateAll((roots) => {
      function light(rgb) {
        const [r, g, b] = rgb
          .match(/\d+/g)
          .slice(0, 3)
          .map((v) => +v / 255)
          .map((v) =>
            v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
          );
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }
      return roots.map((node) => {
        const el = node.querySelector(".primary");
        const css = getComputedStyle(el);
        const a = light(css.color),
          b = light(css.backgroundColor);
        return [
          (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
          el.getBoundingClientRect().right <=
            node.getBoundingClientRect().right,
        ];
      });
    });
    assert.equal(checks.length, 10);
    for (const [contrast, inside] of checks) {
      assert.ok(contrast >= 4.5);
      assert.ok(inside);
    }
    await root.locator(".primary").first().focus();
    assert.notEqual(
      await root
        .locator(".primary")
        .first()
        .evaluate((el) => getComputedStyle(el).outlineStyle),
      "none",
    );
  },
);
await scenario(
  "filter combinations and host results",
  `function Demo(){
 const [value,set]=useState({});
 return <><FileBrowser files={files} height={520} filters={true} customFilters={[{id:"small",label:"Under 10",predicate:f=>f.size<10}]} onFilterChange={set} filterValue={value}/>
 <FileBrowser files={files} filters={{manual:true}} filterValue={value} height={290}/></>
}root.render(<Demo/>);`,
  async (page, root, button) => {
    await button("Filters").press("Enter");
    const dialog = root.locator("dialog");
    await dialog
      .getByRole("combobox", { name: "File type" })
      .selectOption("image");
    await dialog.getByLabel("Min bytes").fill("8");
    await dialog.getByLabel("Under 10").check();
    await dialog.getByRole("button", { name: "Apply filters" }).press("Enter");
    assert.equal(await root.locator(".card").count(), 1);
    assert.equal(
      await page.locator(".h2fb").last().locator(".card").count(),
      2,
    );
    assert.equal(await root.locator(".filter-chip").count(), 3);
    await button("Remove Images filter").click();
    assert.equal(await root.locator(".card").count(), 1);
    await button("Clear filters").click();
    assert.equal(await root.locator(".card").count(), 2);
    await button("Filters").click();
    await dialog.getByLabel("Modified from").fill("2020-01-01");
    await dialog.getByRole("button", { name: "Apply filters" }).click();
    assert.equal(await root.locator(".card").count(), 0);
    assert.equal(await root.locator(".folder-card").count(), 1);
  },
);
await scenario(
  "shortcut scope and conflicts",
  `root.render(<><FileBrowser initialFiles={files} shortcuts={{search:"Alt+S",help:"F2",commands:"Alt+S",quick:false}}/><FileBrowser initialFiles={files} shortcuts={false}/></>);`,
  async (page, root, button) => {
    const entry = root.locator('[data-entry="a"] .card').first(),
      input = root.getByPlaceholder("Search files");
    await entry.focus();
    await page.keyboard.press("/");
    await page.keyboard.press("Control+k");
    await page.keyboard.press("Alt+s");
    assert(await input.evaluate((e) => document.activeElement === e));
    await page.keyboard.press("F2");
    assert.equal(await root.locator("dialog").count(), 0);
    await entry.focus();
    await page.keyboard.press("Space");
    assert.equal(await root.locator("dialog").count(), 0);
    await page.keyboard.press("F2");
    const help = root.locator("dialog");
    await help.waitFor();
    assert.match(await help.innerText(), /Alt \+ S/);
    assert.doesNotMatch(await help.innerText(), /Command palette/);
    await page.keyboard.press("Escape");
    await page
      .locator(".h2fb")
      .last()
      .locator('[data-entry="a"] .card')
      .first()
      .focus();
    await page.keyboard.press("F2");
    await page.keyboard.press("Control+k");
    await settled(page);
    assert.equal(await page.locator("dialog").count(), 0);
  },
);
await scenario(
  "isolated preference storage and reset",
  `const db=window.db={a:'{"version":1,"theme":"dark","view":"unknown","width":900}',b:'{"version":0,"theme":"dark"}'};
const storage={getItem:k=>db[k],setItem:(k,v)=>db[k]=v,removeItem:k=>delete db[k]};
const bad={getItem(){throw Error()},setItem(){throw Error()},removeItem(){throw Error()}};
const ref={current:null};window.reset=()=>ref.current.resetPreferences();
function App(){const [n,set]=useState(0);window.reloadPanels=()=>set(n+1);return <div key={n}>{["a","b","c"].map(key=><FileBrowser key={key} initialFiles={files} height={540} ref={key==="a"?ref:null} preferences={{key,storage:key==="c"?bad:storage}} defaultAppearance={{theme:"light"}}/>)}</div>};root.render(<App/>);`,
  async (page, root, button) => {
    assert.equal(await root.getAttribute("data-theme"), "dark");
    assert.equal(
      await page.locator(".h2fb").nth(1).getAttribute("data-theme"),
      "light",
    );
    await root.getByPlaceholder("Search files").fill("Alpha");
    await button("List view").click();
    await page.waitForFunction(() => JSON.parse(window.db.a).view === "list");
    assert.doesNotMatch(
      await page.evaluate(() => window.db.a),
      /Alpha|Photos|900|query|files/,
    );
    assert.equal(await page.evaluate(() => JSON.parse(window.db.b).version), 0);
    const before = await root.elementHandle();
    await page.evaluate(() => window.reloadPanels());
    await page.waitForFunction((e) => !e.isConnected, before);
    await root.locator('[data-entry="a"]').first().waitFor();
    await root.locator(".rows").waitFor();
    assert.equal(await root.getByPlaceholder("Search files").inputValue(), "");
    await page.evaluate(() => window.reset());
    await root.locator(".card").first().waitFor();
    assert.equal(await root.getAttribute("data-theme"), "light");
    assert.equal(await page.evaluate(() => window.db.a), undefined);
    await page
      .locator(".h2fb")
      .last()
      .getByRole("button", { name: "List view" })
      .click();
  },
);
await scenario(
  "pointer and keyboard groups",
  `root.render(<FileBrowser initialFiles={files} getPermissions={()=>({rename:false})} itemMenu={{placement:"pointer",hidden:["trash"],actions:()=>[{id:"share",label:"Send link",onSelect:c=>window.sent=c.ids}],groups:[{label:"Edit",items:["rename","trash"]},{label:"Share",items:["custom:share","copy","copy"]}]}}/>);`,
  async (page, root, button) => {
    const card = root.locator('[data-entry="a"] .card'),
      dialog = root.locator("dialog");
    await card.click({ button: "right" });
    await dialog.waitFor();
    assert.deepEqual(await dialog.locator(".menu > *").allTextContents(), [
      "Share",
      "Send link",
      "Copy",
    ]);
    await page.setViewportSize({ width: 380, height: 350 });
    await page.waitForFunction(() => {
      const b = document.querySelector("dialog").getBoundingClientRect();
      return b.right <= innerWidth && b.bottom <= innerHeight;
    });
    await page.keyboard.press("ArrowDown");
    assert.equal(
      await page.evaluate(() => document.activeElement.textContent),
      "Copy",
    );
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    assert(await card.evaluate((e) => document.activeElement === e));
    await page.keyboard.press("Shift+F10");
    await dialog.locator(".custom-action").click();
    assert.deepEqual(await page.evaluate(() => window.sent), ["a"]);
    await root.locator('[data-entry="a"] .icon').last().click();
    await settled(page);
    await dialog.waitFor();
    assert.equal(await dialog.getAttribute("data-pointer"), "true");
  },
);
await scenario(
  "non-modal item popover and empty-space menu",
  `root.render(<FileBrowser initialFiles={files} height={560}/>);`,
  async (page, root) => {
    const dialog = root.locator("dialog"),
      more = root.locator('[data-entry="a"] .icon').last();
    await root.locator('[data-entry="a"] .card').click({ button: "right" });
    await dialog.waitFor();
    assert.equal(await dialog.evaluate((d) => d.matches(":modal")), false);
    assert(
      await dialog.evaluate((d) => {
        const b = d.getBoundingClientRect(),
          r = d.closest(".h2fb").getBoundingClientRect();
        return b.left >= r.left && b.right <= r.right && b.top >= r.top && b.bottom <= r.bottom;
      }),
    );
    await root.locator("main h1").click();
    await dialog.waitFor({ state: "detached" });
    await more.click();
    await dialog.waitFor();
    await more.click();
    await dialog.waitFor({ state: "detached" });
    await root.locator("main h1").click({ button: "right" });
    await dialog.waitFor();
    assert.deepEqual(await dialog.locator(".menu > *").allTextContents(), [
      "New folder",
      "Upload",
      "Select all",
      "Grid view",
      "List view",
      "Column view",
    ]);
    await dialog.getByRole("button", { name: "List view" }).click();
    await dialog.waitFor({ state: "detached" });
    await root.locator(".row").first().waitFor();
  },
);
await scenario(
  "RTL navigation and compact drawer",
  `files[1].name="مشروع 12 한글.txt";root.render(<><FileBrowser initialFiles={files} direction="rtl" height={570}/><div style={{width:360}}><FileBrowser compact direction="rtl" initialFiles={files}/></div></>);`,
  async (page, root, button) => {
    const card = root.locator('[data-entry="a"] .card');
    await card.waitFor();
    assert((await root.locator("aside").boundingBox()).x > 700);
    assert.equal(
      await card.locator("bdi").evaluate((e) => getComputedStyle(e).direction),
      "rtl",
    );
    assert.equal(
      await root
        .locator(".nav-steps svg")
        .first()
        .evaluate((e) => getComputedStyle(e).scale),
      "-1 1",
    );
    await card.focus();
    await page.keyboard.press("Space");
    await root.locator("dialog").waitFor();
    await page.keyboard.press("ArrowLeft");
    await root.getByRole("dialog", { name: "Beta.png" }).waitFor();
    await page.keyboard.press("Escape");
    await button("Column view").click();
    const folder = root.locator('[data-entry="folder"] .branch-name');
    await folder.focus();
    await page.keyboard.press("ArrowLeft");
    await root.locator('[data-entry="c"]').waitFor();
    await page.keyboard.press("ArrowRight");
    assert(await folder.evaluate((e) => document.activeElement === e));
    const small = page.locator(".h2fb").last();
    await small.getByRole("button", { name: "Open menu" }).click();
    const drawer = small.locator("aside.shown");
    await drawer.waitFor();
    await settled(page);
    assert(
      await small.evaluate(
        (el) =>
          Math.abs(
            el.getBoundingClientRect().right -
              el.querySelector("aside.shown").getBoundingClientRect().right,
          ) < 4,
      ),
    );
  },
);
