import assert from "node:assert/strict";
import { scenario, settled } from "./scenario.mjs";
const cli = process.argv[2];
if (!cli || cli === "skeleton")
  await scenario(
    "skeleton follows the layout and respects host status content",
    `window.calls=0;
  function App() {
    const [status,set]=useState("loading");
    const [view,setView]=useState("list");
    window.setStatus=set; window.setLayout=setView;
    return <FileBrowser files={files} view={view} skeleton height={410}
      status={status} statusContent={{loading:"Fetching records"}} onRetry={()=>window.calls++}/>;
  }root.render(<App/>);`,
    async (page, root, button) => {
      await root.getByRole("status").getByText("Fetching records").waitFor();
      assert.equal(await root.getAttribute("aria-busy"), "true");
      const placeholder = root.locator(".loading-skeleton");
      assert.equal(await placeholder.getAttribute("aria-hidden"), "true");
      for (const view of ["list", "grid", "columns"]) {
        await page.evaluate((v) => window.setLayout(v), view);
        await root
          .locator(`.loading-skeleton[data-layout="${view}"]`)
          .waitFor();
      }
      await page.evaluate(() => window.setStatus("error"));
      await button("Try again").click();
      assert.equal(await page.evaluate(() => window.calls), 1);
      assert.equal(await placeholder.count(), 0);
      await page.evaluate(() => window.setStatus("ready"));
      await root.locator('[data-entry="a"]').waitFor();
      assert.equal(await root.getAttribute("aria-busy"), null);
    },
  );

if (!cli || cli === "sidebar")
  await scenario(
    "sidebar size is keyboard and pointer adjustable, persisted and optional",
    `window.widths=[];
  const data = {};
  const prefs = {key:"size",storage:{getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v,removeItem:k=>delete data[k]}};
  function App() {
    const [instance,remount]=useState(0);
    window.remount=()=>remount(n=>n+1);
    return <><FileBrowser key={instance} files={files} direction="rtl" height={360} preferences={prefs}
      sidebar={{width:240,onWidthChange:w=>window.widths.push(w)}}/>
      <FileBrowser files={files} sidebar={{width:260,resizable:false}} height={265}/></>;
  }root.render(<App/>);`,
    async (page, root) => {
      const grip = root.getByRole("separator", { name: "Sidebar width" });
      const sidebar = root.locator("aside");
      assert.equal(
        await grip.getAttribute("aria-controls"),
        await sidebar.getAttribute("id"),
      );
      assert.equal(await grip.getAttribute("aria-valuenow"), "240");
      await grip.press("ArrowLeft");
      assert.equal(await grip.getAttribute("aria-valuenow"), "252");
      const box = await grip.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + 50);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2 - 26, box.y + 50);
      await page.mouse.up();
      // React renders pointer moves in a later task, which a busy runner delays.
      await root.locator('.sidebar-grip[aria-valuenow="278"]').waitFor();
      assert.deepEqual(await page.evaluate(() => window.widths), [252, 278]);
      await page.evaluate(() => window.remount());
      assert.equal(await grip.getAttribute("aria-valuenow"), "278");
      assert.equal(
        await page.locator(".h2fb").last().getByRole("separator").count(),
        0,
      );
      await page.setViewportSize({ width: 460, height: 830 });
      assert.equal(await grip.isVisible(), false);
    },
  );

if (!cli || cli === "details")
  await scenario(
    "controlled details follow selection and restore focus",
    `window.toggles=[];
  function Host(){
    const [open,setOpen]=useState(false);
    const [selected,setSelected]=useState(["a"]);
    window.choose=setSelected;
    return <FileBrowser files={files} selectedIds={selected} onSelectionChange={setSelected} height={410}
      detailsPanel={{open,onOpenChange:o=>{setOpen(o);window.toggles.push(o)},render:f=><p>Owner {f.metadata.owner}</p>}}/>;
  }root.render(<Host/>);`,
    async (page, root, button) => {
      await button("File details").click();
      const details = root.getByRole("region", { name: "File details" });
      await details.getByText("Owner Zoe").waitFor();
      await page.evaluate(() => window.choose(["b"]));
      await details.getByText("Owner Amy").waitFor();
      await page.setViewportSize({ width: 460, height: 810 });
      await details.waitFor();
      assert.equal(
        await root
          .locator(".library")
          .evaluate((e) => getComputedStyle(e).flexDirection),
        "column",
      );
      await button("Close details").click();
      assert.equal(await details.count(), 0);
      assert.deepEqual(await page.evaluate(() => window.toggles), [
        true,
        false,
      ]);
      assert.equal(
        await button("File details").evaluate(
          (e) => e === document.activeElement,
        ),
        true,
      );
    },
  );

if (!cli || cli === "hover")
  await scenario(
    "hover previews are delayed, keyboard accessible and respect permissions",
    `const url="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Cpath d='M0 0h8v8H0z'/%3E%3C/svg%3E";
 const photos=files.map(f=>({...f,url,image:!f.folder,mime:"image/svg+xml"}));
 function Host(){const [allow,set]=useState(true);window.block=()=>set(false);
 return <><FileBrowser files={photos} height={560} hoverPreview={{delay:200}} getPermissions={()=>({preview:allow})}/>
 <FileBrowser files={photos} height={410}/></>;}
 root.render(<Host/>);`,
    async (page, root) => {
      const card = root.locator('[data-entry="a"] .card');
      const tip = root.locator(".hover-preview");
      await card.scrollIntoViewIfNeeded();
      await card.hover();
      assert.equal(await tip.count(), 0);
      await tip.getByText("Alpha.txt").waitFor();
      await page.mouse.move(3, 3);
      await tip.waitFor({ state: "detached" });
      await page.keyboard.press("Tab");
      await card.focus();
      await tip.waitFor();
      await page.evaluate(() => window.block());
      await tip.waitFor({ state: "detached" });
      assert.equal(
        await page.locator(".h2fb").last().locator(".hover-preview").count(),
        0,
      );
    },
  );

if (!cli || cli === "presets")
  await scenario(
    "view presets compose with theme and explicit layouts",
    `import { viewPresets } from "h2-react-file-browser";
  window.presets=viewPresets;
  root.render(<><FileBrowser initialFiles={files} viewPreset="gallery" theme="soft" height={430}/>
  <FileBrowser initialFiles={files} viewPreset="workspace" height={280}/>
  <FileBrowser initialFiles={files} viewPreset="columns" height={280}/>
  <FileBrowser initialFiles={files} viewPreset="gallery" defaultView="list" height={280}/></>);`,
    async (page, root, button) => {
      await root.locator(".grid").waitFor();
      assert.equal(await root.getByRole("slider").inputValue(), "260");
      const panels = page.locator(".h2fb");
      await panels.nth(1).locator(".row-name").first().waitFor();
      await panels.nth(2).locator(".pane").first().waitFor();
      await panels.nth(3).locator(".row-name").first().waitFor();
      assert.equal(
        await page.evaluate(() => window.presets.workspace.view),
        "list",
      );
      await root.locator('[data-entry="a"] .check').press("Enter");
      await button("List view").click();
      await root.locator(".row-name").first().waitFor();
      assert.equal(
        await root.getByRole("status").first().textContent(),
        "1 selected",
      );
    },
  );

if (!cli || cli === "gestures")
  await scenario(
    "touch gestures preserve direction, scrolling and accessible controls",
    `const url="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Cpath fill='salmon' d='M0 0h8v8H0z'/%3E%3C/svg%3E";
 const photos=files.map(f=>({...f,url,image:!f.folder,mime:"image/svg+xml"}));
 root.render(<FileBrowser initialFiles={photos} gestures direction="rtl" height={600}/>);`,
    async (page, root, button) => {
      const card = root.locator('[data-entry="a"] .card');
      await card.dispatchEvent("pointerdown", {
        pointerId: 6,
        pointerType: "touch",
        isPrimary: true,
        clientX: 60,
        clientY: 100,
      });
      await card.dispatchEvent("pointermove", {
        pointerId: 6,
        pointerType: "touch",
        isPrimary: true,
        clientX: 60,
        clientY: 170,
      });
      await card.dispatchEvent("pointerup", {
        pointerId: 6,
        pointerType: "touch",
        isPrimary: true,
      });
      await card.dispatchEvent("pointerdown", {
        pointerId: 7,
        pointerType: "touch",
        isPrimary: true,
        clientX: 60,
        clientY: 100,
      });
      await root.getByRole("dialog").waitFor();
      await page.keyboard.press("Escape");
      await card.click();
      const stage = root.locator(".stage");
      const image = stage.locator(":scope > img");
      await image.waitFor();
      await button("Zoom image").press("Enter");
      assert.equal(await image.evaluate((e) => getComputedStyle(e).scale), "2");
      await button("Reset image zoom").click();
      assert.equal(await image.evaluate((e) => getComputedStyle(e).scale), "1");

      await image.evaluate((e) => {
        const fire = (type, points, changed = points) => {
          const event = new Event(type, { bubbles: true, cancelable: true });
          Object.defineProperties(event, {
            touches: {
              value: points.map(([clientX, clientY]) => ({ clientX, clientY })),
            },
            changedTouches: {
              value: changed.map(([clientX, clientY]) => ({
                clientX,
                clientY,
              })),
            },
          });
          e.dispatchEvent(event);
        };
        fire("touchstart", [
          [100, 180],
          [150, 180],
        ]);
        fire("touchmove", [
          [75, 180],
          [175, 180],
        ]);
        fire(
          "touchend",
          [],
          [
            [75, 180],
            [175, 180],
          ],
        );
      });
      await button("Reset image zoom").waitFor();
      assert.equal(await image.evaluate((e) => getComputedStyle(e).scale), "2");
      await button("Reset image zoom").click();
      await image.evaluate((e) => {
        const fire = (type, touches, changedTouches) => {
          const event = new Event(type, { bubbles: true, cancelable: true });
          Object.defineProperties(event, {
            touches: { value: touches },
            changedTouches: { value: changedTouches },
          });
          e.dispatchEvent(event);
        };
        fire("touchstart", [{ clientX: 100, clientY: 100 }], []);
        fire("touchend", [], [{ clientX: 180, clientY: 245 }]);
      });
      assert.equal(await image.getAttribute("alt"), "Alpha.txt");
      await image.evaluate((e) => {
        const down = new Event("touchstart", { bubbles: true });
        const up = new Event("touchend", { bubbles: true });
        Object.defineProperty(down, "touches", {
          value: [{ clientX: 100, clientY: 100 }],
        });
        Object.defineProperties(up, {
          touches: { value: [] },
          changedTouches: { value: [{ clientX: 205, clientY: 102 }] },
        });
        e.dispatchEvent(down);
        e.dispatchEvent(up);
      });
      await stage.getByRole("img", { name: "Beta.png" }).waitFor();
      assert.equal(await button("Zoom image").count(), 1);
    },
  );

if (!cli || cli === "audit")
  await scenario(
    "favorite toggle, context empty states, add actions, hit areas and toast",
    `const all=[...files.map(f=>f.id==="b"?{...f,star:true}:f),
    {id:"empty",name:"Empty",folder:true,parent:"root",date:0},
    {id:"sub",name:"Sub",folder:true,parent:"folder",date:0}];
  root.render(<FileBrowser initialFiles={all} defaultView="list" height={700}/>);`,
    async (page, root, button) => {
      const main = root.locator("main");
      const side = root.locator("aside");
      // Lightbox favorite: outline when off, gold when on.
      const star = async () =>
        root
          .locator(".info-title .icon")
          .evaluate((e) => [
            e.getAttribute("aria-pressed"),
            getComputedStyle(e.querySelector("svg")).fill,
          ]);
      for (const [id, expected] of [
        ["b", ["true", "rgb(255, 196, 86)"]],
        ["a", ["false", "none"]],
      ]) {
        await main.locator(`[data-entry="${id}"] .row-name`).click();
        await root.locator(".info-title").waitFor();
        assert.deepEqual(await star(), expected);
        await page.keyboard.press("Escape");
        await root.locator(".info-title").waitFor({ state: "detached" });
      }
      // Checkbox hit area reaches past its 18px box.
      const box = await main.locator('[data-entry="a"] .check').boundingBox();
      assert.equal(Math.round(box.width), 18);
      assert.equal(
        await page.evaluate(
          ([x, y]) =>
            document.elementFromPoint(x, y)?.closest(".check")?.role ?? null,
          [box.x - 3, box.y + box.height / 2],
        ),
        "checkbox",
      );
      const expander = await side
        .getByRole("button", { name: "Expand Photos" })
        .boundingBox();
      assert.ok(expander.width >= 24 && expander.height >= 24);
      assert.equal(
        await root
          .locator(".search kbd")
          .evaluate((e) => getComputedStyle(e).fontSize),
        "12px",
      );
      // Search: no add actions; empty state clears the query.
      const adds = () =>
        main
          .locator(".buttons")
          .getByRole("button", { name: /^(New folder|Upload)$/ })
          .count();
      assert.equal(await adds(), 2);
      await root.locator(".search input").fill("zzz");
      await main.getByText("No matching files").waitFor();
      assert.equal(await adds(), 0);
      await main
        .locator(".empty")
        .getByRole("button", { name: "Clear search" })
        .click();
      assert.equal(await root.locator(".search input").inputValue(), "");
      await main.locator('[data-entry="a"]').waitFor();
      // Empty folder offers upload in place of leaving it.
      await side.getByRole("button", { name: "Empty", exact: true }).click();
      const empty = main.locator(".empty");
      await empty.getByText("Drop files here to add them").waitFor();
      assert.equal(
        await empty.getByRole("button", { name: "Upload" }).count(),
        1,
      );
      assert.equal(
        await empty.getByRole("button", { name: "View all files" }).count(),
        0,
      );
      // Trash: no add actions, no space-menu create/upload.
      await side.getByRole("button", { name: "Trash", exact: true }).click();
      await main.getByText("Trash is empty").waitFor();
      assert.equal(await adds(), 0);
      await main.click({ button: "right", position: { x: 300, y: 400 } });
      const menu = root.locator("dialog[open]");
      await menu.waitFor();
      assert.equal(
        await menu
          .getByRole("button", { name: /^(New folder|Upload)$/ })
          .count(),
        0,
      );
      await page.keyboard.press("Escape");
      // Toast sits in the pane's bottom padding when no bar is shown.
      await side
        .getByRole("button", { name: "All files", exact: true })
        .click();
      await main
        .locator('[data-entry="a"] .row-name')
        .click({ button: "right" });
      await menu.waitFor();
      await menu.getByRole("button", { name: "Move to trash" }).click();
      const toast = root.locator(".toast");
      await toast.waitFor();
      assert.equal(
        await toast.evaluate((e) => getComputedStyle(e).bottom),
        "24px",
      );
      void button;
    },
  );

for (const touch of !cli || cli === "hit" ? [false, true] : [])
  await scenario(
    `${touch ? "44px touch" : "24px mouse"} hit areas and the shared preview accent`,
    `const all=[...files,{id:"sub",name:"Sub",folder:true,parent:"folder",date:0}];
  root.render(<FileBrowser initialFiles={all} defaultView="list" height={800} settings/>);`,
    async (page, root) => {
      // Click extent around each control's center, stopping at other elements.
      const small = (selector) =>
        root.evaluate((el, selector) => {
          const min = matchMedia("(pointer: coarse)").matches ? 44 : 24;
          const found = [];
          let count = 0;
          for (const e of el.querySelectorAll(selector)) {
            if (!e.checkVisibility()) continue;
            e.scrollIntoView({ block: "center" });
            const r = e.getBoundingClientRect();
            const x = r.x + r.width / 2;
            const y = r.y + r.height / 2;
            const hit = (dx, dy) =>
              e.contains(document.elementFromPoint(x + dx, y + dy));
            const reach = (dx, dy) => {
              let n = 0;
              while (n < 60 && hit(dx * (n + 0.5), dy * (n + 0.5))) n += 0.5;
              return n;
            };
            const w = reach(-1, 0) + reach(1, 0);
            const h = reach(0, -1) + reach(0, 1);
            count++;
            // Half-pixel probes lose up to 1px in total.
            if (w < min - 1 || h < min - 1)
              found.push(`${e.ariaLabel ?? e.className} ${w}x${h}`);
          }
          return { count, found };
        }, selector);
      const accent = () =>
        root.evaluate((e) => getComputedStyle(e).getPropertyValue("--accent"));
      for (const view of ["Grid view", "Column view", "List view"]) {
        await root.getByRole("button", { name: view }).click();
        await settled(page);
        const { count, found } = await small(
          ":is(.icon, .check, .sort select)",
        );
        assert.ok(count > 10);
        assert.deepEqual(found, [], view);
      }
      assert.equal(
        await page.evaluate(() => matchMedia("(pointer: coarse)").matches),
        touch,
      );
      const library = await accent();
      await root.locator('[data-entry="b"] .row-name').click();
      await root.locator(".info-title").waitFor();
      assert.equal(await accent(), library);
      assert.deepEqual(
        (await small(touch ? ".icon" : ".icon, dd button")).found,
        [],
      );
    },
    touch ? { hasTouch: true, isMobile: true } : {},
  );
