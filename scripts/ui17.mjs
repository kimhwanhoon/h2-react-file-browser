import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";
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
      assert.equal(await grip.getAttribute("aria-valuenow"), "278");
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
