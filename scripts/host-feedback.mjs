import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";

await scenario(
  "folder actions anchor to the trigger and fit narrow panels",
  `window.resizePanel = (width) => document.querySelector(".embed").style.width = width;
root.render(<div className="embed" style={{width: 500}}>
 <FileBrowser initialFiles={files} height={640} defaultAppearance={{reduceMotion:true}} />
</div>);`,
  async (page, root, button) => {
    await button("Actions for Photos").click();
    const menu = root.locator("dialog[data-pointer][open]");
    await menu.waitFor();
    assert.equal(await menu.evaluate((el) => el.matches(":modal")), false);
    for (const width of ["280px", "240px"]) {
      await page.evaluate((w) => window.resizePanel(w), width);
      await page.waitForFunction(() => {
        const panel = document.querySelector(".h2fb").getBoundingClientRect();
        const dialog = document.querySelector("dialog").getBoundingClientRect();
        return dialog.left >= panel.left && dialog.right <= panel.right;
      });
    }
  },
);

await scenario(
  "context menus open at the pointer in an offset panel",
  `window.setDir = (direction) => root.render(<div className="embed" style={{padding: "90px 0 0 120px", width: 900}}>
 <FileBrowser initialFiles={files} height={640} direction={direction} defaultAppearance={{reduceMotion:true}} />
</div>); window.setDir("ltr");`,
  async (page, root) => {
    const menu = root.locator("dialog[data-pointer][open]");
    for (const dir of ["ltr", "rtl"]) {
      await page.evaluate((value) => window.setDir(value), dir);
      await page.locator(`.h2fb[dir=${dir}]`).waitFor();
      const { x, y } = await root.locator("main h1").boundingBox();
      const point = { x: Math.round(x) + 5, y: Math.round(y) + 5 };
      await page.mouse.click(point.x, point.y, { button: "right" });
      await menu.waitFor();
      const box = await menu.boundingBox();
      const edge = dir === "rtl" ? box.x + box.width : box.x;
      assert(Math.abs(edge - point.x) <= 1, `${dir} ${edge} ${point.x}`);
      assert(Math.abs(box.y - point.y) <= 1, `${dir} ${box.y} ${point.y}`);
      await page.keyboard.press("Escape");
      await menu.waitFor({ state: "hidden" });
    }
  },
);

await scenario(
  "a canceled menu trigger press leaves the next host click intact",
  `root.render(<><button id="outside" onClick={e=>e.currentTarget.textContent="Activated"}>Host</button>
<FileBrowser initialFiles={files} height={600} defaultAppearance={{reduceMotion:true}}/></>);`,
  async (page, root, button) => {
    const trigger = button("Actions for Alpha.txt");
    const menu = root.locator("dialog[data-pointer][open]");
    await trigger.click();
    await menu.waitFor();
    await trigger.click();
    await menu.waitFor({ state: "hidden" });
    await trigger.click();
    await menu.waitFor();
    const rect = await trigger.boundingBox();
    await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
    await page.mouse.down();
    await page.mouse.move(10, 800);
    await page.mouse.up();
    await menu.waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Host", exact: true }).press("Enter");
    await page.getByRole("button", { name: "Activated", exact: true }).waitFor();
  },
);

await scenario(
  "partially rejected picker uploads keep the file without offering Undo",
  `root.render(<FileBrowser mode="picker" initialFiles={files}
 pickerActions={{upload:true}} uploadOptions={{accept:[".txt"]}} />);`,
  async (page, root, button) => {
    await root.locator("input[type=file]").setInputFiles([
      { name: "Accepted.txt", mimeType: "text/plain", buffer: Buffer.from("ok") },
      { name: "Rejected.png", mimeType: "image/png", buffer: Buffer.from("no") },
    ]);
    await root.getByText("Accepted.txt", { exact: true }).waitFor();
    await root.getByText("Files rejected · 1", { exact: true }).waitFor();
    assert.equal(await button("Undo").count(), 0);
  },
);

await scenario(
  "lazy cards distinguish unknown counts from zero after the last child is deleted",
  `function Host(){
 const [entries, setEntries] = useState(files.filter(f=>f.id!=="c"));
 const [custom, setCustom] = useState(true);
 return <><button onClick={()=>setCustom(false)}>Default cards</button>
 <FileBrowser files={entries} height={640} deleteMode="permanent" onFilesChange={setEntries}
 renderFolderCard={custom ? ({folder,count,countKnown})=><span>{folder.name} {countKnown?count:"unknown"}</span> : undefined}
 lazyFolders={{canLoad: f=>f.id==="folder",load:async()=>files.filter(f=>f.id==="c"),
  onLoaded:(_, children)=>setEntries(rows=>[...rows, ...children])}} /></>;
}root.render(<Host/>);`,
  async (page, root, button) => {
    const folder = root.locator('.folder-card [type="button"]').first();
    await folder.getByText("Photos unknown").waitFor();
    await folder.click();
    await root.getByText("Child.jpg", { exact: true }).waitFor();
    await button("Actions for Child.jpg").click();
    const remove = (dialog) =>
      root.locator(dialog).getByRole("button", { name: "Delete permanently", exact: true });
    await remove("dialog.actions-dialog").click();
    await remove("dialog.delete-dialog").click();
    await root.getByText("Child.jpg", { exact: true }).waitFor({ state: "hidden" });
    await root.locator("aside").getByText("All files", { exact: true }).first().click();
    await folder.getByText("Photos 0").waitFor();
    await page.getByRole("button", { name: "Default cards" }).click();
    await folder.getByText("0 files", { exact: true }).waitFor();
  },
);

await scenario(
  "header controls update independently of search and shortcuts",
  `function Host(){
 const [header, setHeader] = useState({commands:false,history:true});
 return <><button onClick={()=>setHeader({commands:true,history:false})}>Swap</button>
 <button onClick={()=>setHeader({commands:false,history:false})}>Hide both</button>
 <FileBrowser initialFiles={files} header={header} shortcuts={{commands:false}} /></>;
}root.render(<Host/>);`,
  async (page, root, button) => {
    await button("Undo last change").waitFor();
    assert.equal(await button("Command palette").count(), 0);
    await page.getByRole("button", { name: "Swap" }).click();
    await button("Command palette").waitFor();
    assert.equal(await button("Undo last change").count(), 0);
    await page.getByRole("button", { name: "Hide both" }).click();
    assert.equal(await root.locator(".edit-history").count(), 0);
    await root.getByRole("textbox", { name: "Search files" }).waitFor();
    await root.locator(".card").first().press("Control+k");
    assert.equal(await root.locator("dialog").count(), 0);
  },
);

await scenario(
  "host file opening respects permissions and preserves explicit previews",
  `import {createRef} from "react";
window.opened = [];
const ref = createRef();
window.preview = () => ref.current.openPreview("a");
root.render(<FileBrowser ref={ref} initialFiles={files} fileOpenMode="host"
 getPermissions={item=>({preview:item.id!=="b"})}
 onFileOpen={item=>window.opened.push(item.id)} previewHistory />);`,
  async (page, root) => {
    const card = (id) => root.locator('[data-entry="' + id + '"] .card');
    const before = await page.evaluate(() => history.length);
    await card("a").click();
    await card("a").press("Enter");
    await card("b").click();
    assert.deepEqual(await page.evaluate(() => window.opened), ["a", "a"]);
    assert.equal(await root.locator(".lightbox").count(), 0);
    assert.equal(await page.evaluate(() => history.length), before);
    await card("a").press("Space");
    await root.locator("dialog.quick-dialog").waitFor();
    await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(() => window.preview()), true);
    await root.locator(".lightbox").waitFor();
  },
);
