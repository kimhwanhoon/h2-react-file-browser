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
    await page
      .getByRole("button", { name: "Host", exact: true })
      .press("Enter");
    await page
      .getByRole("button", { name: "Activated", exact: true })
      .waitFor();
  },
);

await scenario(
  "partially rejected picker uploads keep the file without offering Undo",
  `root.render(<FileBrowser mode="picker" initialFiles={files}
 pickerActions={{upload:true}} uploadOptions={{accept:[".txt"]}} />);`,
  async (page, root, button) => {
    await root.locator("input[type=file]").setInputFiles([
      {
        name: "Accepted.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("ok"),
      },
      {
        name: "Rejected.png",
        mimeType: "image/png",
        buffer: Buffer.from("no"),
      },
    ]);
    await root.getByText("Accepted.txt", { exact: true }).waitFor();
    await root
      .getByText(/Files rejected · 1\s+Rejected\.png \(type not allowed\)/)
      .waitFor();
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
      root
        .locator(dialog)
        .getByRole("button", { name: "Delete permanently", exact: true });
    await remove("dialog.actions-dialog").click();
    await remove("dialog.delete-dialog").click();
    await root
      .getByText("Child.jpg", { exact: true })
      .waitFor({ state: "hidden" });
    await root
      .locator("aside")
      .getByText("All files", { exact: true })
      .first()
      .click();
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

await scenario(
  "text files preview from a body or URL and failures explain themselves",
  `import {createRef} from "react";
const ref = createRef();
window.api = ref;
const text = "data:text/plain,From%20a%20URL";
const row = (id, rest) => ({id, name: id, parent: "root", date: 1, ...rest});
root.render(<FileBrowser ref={ref} height={640} defaultAppearance={{reduceMotion:true}}
 getPermissions={item=>({download: item.id !== "denied.md"})}
 initialFiles={[
  row("body.md", {body:"From a body"}), row("README", {body:"From a body"}), row("body.txt", {body:"From a body"}),
  row("url.md", {url:text}), row("LICENSE", {url:text}), row("url.txt", {url:text}),
  row("missing.md"), row("missing.png"),
  row("broken.md", {url:"data:text/plain,%00"}), row("denied.md", {url:"data:text/plain,%00"}),
 ]} />);`,
  async (page, root) => {
    async function check(expected, links) {
      const paper = root.locator(".paper");
      await paper.getByText(expected, { exact: true }).waitFor();
      assert.equal(await paper.getByRole("link").count(), links);
    }
    for (const [id, expected, links] of [
      ["body.md", "From a body", 0],
      ["README", "From a body", 0],
      ["body.txt", "From a body", 0],
      ["url.md", "From a URL", 0],
      ["LICENSE", "From a URL", 0],
      ["url.txt", "From a URL", 0],
      ["missing.md", "No preview content was provided for this file.", 0],
      ["missing.png", "No preview content was provided for this file.", 0],
      [
        "broken.md",
        "Couldn’t load the preview. Try downloading the original.",
        1,
      ],
      ["denied.md", "Couldn’t load the preview.", 0],
    ]) {
      await root.locator(`[data-entry="${id}"] .card`).press("Space");
      await root.locator("dialog.quick-dialog").waitFor();
      await check(expected, links);
      await page.keyboard.press("Escape");
      await root.locator("dialog").waitFor({ state: "hidden" });
      await page.evaluate((x) => window.api.current.openPreview(x), id);
      await root.locator(".lightbox").waitFor();
      await check(expected, links);
      await page.keyboard.press("Escape");
      await root.locator(".lightbox").waitFor({ state: "hidden" });
    }
  },
);

await scenario(
  "download links use downloadUrl and fall back to url",
  `import {createRef} from "react";
const ref = createRef();
window.api = ref;
root.render(<FileBrowser ref={ref} height={640} defaultAppearance={{reduceMotion:true}} initialFiles={[
 {id:"signed",name:"Signed.zip",parent:"root",date:1,url:"data:,view",downloadUrl:"data:,save"},
 {id:"only",name:"Only.md",parent:"root",date:1,downloadUrl:"data:,save"},
 {id:"plain",name:"Plain.zip",parent:"root",date:1,url:"data:,view"}]} />);`,
  async (page, root, button) => {
    for (const [id, name, href] of [
      ["signed", "Signed.zip", "data:,save"],
      ["only", "Only.md", "data:,save"],
      ["plain", "Plain.zip", "data:,view"],
    ]) {
      await button(`Actions for ${name}`).click();
      const menu = root.locator("dialog[data-pointer][open]");
      const link = menu.getByRole("link", { name: "Download" });
      assert.equal(await link.getAttribute("href"), href);
      await page.keyboard.press("Escape");
      await menu.waitFor({ state: "hidden" });
      await page.evaluate((x) => window.api.current.openPreview(x), id);
      const links = root.locator("a[download]");
      await links.nth(1).waitFor();
      assert.deepEqual(
        await links.evaluateAll((all) =>
          all.map((a) => a.getAttribute("href")),
        ),
        [href, href],
      );
      await page.keyboard.press("Escape");
      await root.locator(".lightbox").waitFor({ state: "hidden" });
    }
  },
);

await scenario(
  "hosts size context popovers per instance",
  `window.setMenu = (itemMenu, width = 900, direction = "ltr") => root.render(<>
 <div className="embed" style={{width}}><FileBrowser initialFiles={files} height={640} itemMenu={itemMenu}
  direction={direction} defaultAppearance={{reduceMotion:true}} /></div>
 <FileBrowser initialFiles={files} height={640} defaultAppearance={{reduceMotion:true}} /></>);
window.setMenu({width:240,maxHeight:200});`,
  async (page, root, button) => {
    const menu = root.locator("dialog[data-pointer][open]");
    const size = () => menu.evaluate((el) => [el.offsetWidth, el.offsetHeight]);
    async function close() {
      await page.keyboard.press("Escape");
      await menu.waitFor({ state: "hidden" });
    }
    for (const open of [
      () => button("Actions for Alpha.txt").click(),
      () => button("Actions for Photos").click(),
      () => root.locator('[data-entry="a"] .card').click({ button: "right" }),
      () => root.locator("main h1").click({ button: "right" }),
    ]) {
      await open();
      await menu.waitFor();
      assert.deepEqual(await size(), [240, 200]);
      await close();
    }
    // Every action stays reachable by keyboard while the menu scrolls.
    await button("Actions for Alpha.txt").click();
    await menu.waitFor();
    const count = await menu.locator(".menu button, .menu a[href]").count();
    for (const key of [
      "Home",
      ...Array(count - 1).fill("ArrowDown"),
      "Home",
      "End",
    ]) {
      await page.keyboard.press(key);
      assert(
        await menu.evaluate((el) => {
          const box = el.getBoundingClientRect();
          const item = document.activeElement.getBoundingClientRect();
          return (
            el.contains(document.activeElement) &&
            item.top >= box.top - 1 &&
            item.bottom <= box.bottom + 1
          );
        }),
        key,
      );
    }
    // Props update an open menu.
    await page.evaluate(() => window.setMenu({ width: 320, maxHeight: 260 }));
    await page.waitForFunction(() => {
      const el = document.querySelector("dialog[data-pointer]");
      return el.offsetWidth === 320 && el.offsetHeight === 260;
    });
    await page.evaluate(() => window.setMenu(undefined));
    await page.waitForFunction(
      () => document.querySelector("dialog[data-pointer]").offsetWidth === 292,
    );
    await close();
    for (const dir of ["ltr", "rtl"]) {
      await page.evaluate((d) => window.setMenu({ width: 600 }, 240, d), dir);
      await page.locator(`.embed .h2fb[dir=${dir}]`).waitFor();
      await button("Actions for Alpha.txt").click();
      await menu.waitFor();
      const box = await menu.boundingBox();
      const panel = await root.boundingBox();
      assert(
        box.x >= panel.x && box.x + box.width <= panel.x + panel.width,
        dir,
      );
      await close();
    }
    const other = page.locator(".h2fb").nth(1);
    await other
      .getByRole("button", { name: "Actions for Alpha.txt", exact: true })
      .click();
    const dialog = other.locator("dialog[data-pointer][open]");
    await dialog.waitFor();
    assert.equal(await dialog.evaluate((el) => el.offsetWidth), 292);
  },
);

await scenario(
  "an empty root offers no way back to itself",
  `window.show = (rows) => root.render(<FileBrowser key={rows.length} initialFiles={rows} height={640} />);
window.show(files.filter(f => f.id === "folder" || f.id === "c"));`,
  async (page, root, button) => {
    const empty = root.locator(".empty");
    const hint = empty.getByText(
      "Choose another source folder to see its files.",
    );
    await button("Organize").click();
    await hint.waitFor();
    assert.equal(await button("View all files").count(), 0);
    await root.getByLabel("Source folder").selectOption("trash");
    await button("View all files").click();
    await hint.waitFor();
    await page.evaluate(() => window.show([]));
    await hint.waitFor({ state: "detached" });
    await empty.waitFor();
    assert.equal(await button("View all files").count(), 0);
  },
);

await scenario(
  "folders and files are named in place",
  `window.actions=[];
function Host({controlled}){
 const [entries, setEntries] = useState(files);
 const source = controlled ? {files:entries.map(f=>({...f})), onFilesChange:setEntries} : {initialFiles:files};
 const [,tick] = useState(0); window.rerender = () => tick(n=>n+1);
 return <form onSubmit={e=>{e.preventDefault();window.submitted=true}}><FileBrowser {...source} height={640}
  direction={controlled?"rtl":"ltr"} onFileAction={a=>window.actions.push([a.type,a.name])} defaultAppearance={{reduceMotion:true}}/></form>;
}
window.mount = controlled => root.render(<Host key={controlled} controlled={controlled}/>);
window.mount(false);`,
  async (page, root, button) => {
    const field = root.locator("[name=filename]");
    const main = root.locator("main");
    const gone = () => field.waitFor({ state: "detached" });
    const actions = () => page.evaluate(() => window.actions.splice(0));
    const selection = () =>
      field.evaluate((el) =>
        el.value.slice(el.selectionStart, el.selectionEnd),
      );
    const focused = () =>
      page.evaluate(
        () =>
          document.activeElement.closest("[data-entry]")?.textContent ??
          document.activeElement.textContent,
      );
    for (const controlled of [false, true]) {
      await page.evaluate((x) => window.mount(x), controlled);
      await root
        .locator(`xpath=self::*[@dir="${controlled ? "rtl" : "ltr"}"]`)
        .waitFor();
      for (const view of ["Grid view", "List view", "Column view"]) {
        const name = view.split(" ")[0];
        await button(view).click();
        // Escape leaves nothing behind.
        await button("New folder").click();
        assert.equal(await root.locator("dialog").count(), 0);
        assert.equal(await selection(), "New folder");
        await page.keyboard.press("Escape");
        await gone();
        assert.deepEqual(await actions(), []);
        // Conflicts keep the field open.
        await button("New folder").click();
        await field.fill("Photos");
        await page.keyboard.press("Enter");
        await root.getByRole("alert").waitFor();
        if (controlled) {
          // New entry objects from the host do not discard typed text.
          await page.evaluate(() => window.rerender());
          assert.equal(await field.inputValue(), "Photos");
        }
        await field.fill(name);
        await page.keyboard.press("Enter");
        await gone();
        assert.deepEqual(await actions(), [["create", name]]);
        await main.getByText(name, { exact: true }).first().waitFor();
        assert.match(await focused(), new RegExp(name));
        // Rename selects the stem and saves when focus leaves.
        const file = main.locator('[data-entry="a"]');
        await file.click({ button: "right" });
        await button("Rename").click();
        assert.equal(await root.locator("dialog").count(), 0);
        assert.match(await field.inputValue(), /[.]txt$/);
        assert(!(await selection()).includes("."));
        await field.fill(name + ".txt");
        await field.blur();
        await gone();
        assert.deepEqual(await actions(), [["rename", name + ".txt"]]);
        // An invalid name is dropped when focus leaves.
        await file.click({ button: "right" });
        await button("Rename").click();
        await field.fill("");
        await field.blur();
        await gone();
        assert.deepEqual(await actions(), []);
        await file.getByText(name + ".txt").waitFor();
        // Folders are renamed in place too.
        const folder = main.locator('[data-entry="folder"]');
        await folder.click({ button: "right" });
        await button("Rename").click();
        assert.equal(await selection(), "Photos");
        await page.keyboard.press("Escape");
        await gone();
        assert.match(await focused(), /Photos/);
      }
    }
    assert.equal(await page.evaluate(() => window.submitted), undefined);
  },
);

await scenario(
  "naming, tag and move open as popovers away from an editable item",
  `root.render(<div style={{padding:"60px 0 0 90px",width:900}}><FileBrowser initialFiles={files} height={640}
 renderFileCard={({file})=><span>{file.name}</span>} defaultAppearance={{reduceMotion:true}}/></div>);`,
  async (page, root, button) => {
    const popover = root.locator("dialog[data-pointer][open]");
    const card = root.locator('[data-entry="a"]');
    async function inside() {
      await popover.waitFor();
      const box = await popover.boundingBox();
      const panel = await root.boundingBox();
      assert(box.x >= panel.x && box.x + box.width <= panel.x + panel.width);
      assert(box.y >= panel.y && box.y + box.height <= panel.y + panel.height);
    }
    for (const action of ["Rename", "Change tag", "Move"]) {
      await card.click({ button: "right" });
      const before = await popover.boundingBox();
      await button(action).click();
      await root.locator("dialog:not(.actions-dialog)").waitFor();
      await inside();
      assert(Math.abs((await popover.boundingBox()).x - before.x) <= 1, action);
      await page.keyboard.press("Escape");
      await popover.waitFor({ state: "hidden" });
    }
    await card.click({ button: "right" });
    await button("Rename").click();
    await root.locator("dialog [name=filename]").fill("Custom.txt");
    await page.keyboard.press("Enter");
    await card.getByText("Custom.txt").waitFor();
    // Organize names a folder beside its button.
    await button("Organize").click();
    await button("New folder").click();
    await inside();
    await root.locator("dialog [name=filename]").fill("Desk folder");
    await page.keyboard.press("Enter");
    await root.locator(".targets").getByText("Desk folder").waitFor();
  },
);

await scenario(
  "the command palette stays inside its panel",
  `window.hostClicks=0;window.opened=[];
root.render(<><button id="host" onClick={()=>window.hostClicks++}>Host</button>
<div style={{margin:"40px 0 1400px 300px",width:700}}><FileBrowser initialFiles={files} height={360}
 onItemOpen={(item)=>window.opened.push(item.id)} defaultAppearance={{reduceMotion:true}}/></div></>);`,
  async (page, root, button) => {
    const palette = page.getByRole("dialog", { name: "Command palette" });
    const input = palette.getByRole("combobox");
    const trigger = button("Command palette");
    const focused = (target) =>
      target.evaluate((el) => el === document.activeElement);
    async function open() {
      await trigger.focus();
      await page.keyboard.press("Enter");
      await palette.waitFor();
      assert.equal(await focused(input), true);
      const box = await palette.boundingBox();
      const panel = await root.boundingBox();
      assert(
        box.x >= panel.x &&
          box.x + box.width <= panel.x + panel.width &&
          box.y >= Math.max(0, panel.y) &&
          box.y + box.height <= panel.y + panel.height,
        JSON.stringify([box, panel]),
      );
      assert(
        Math.abs(box.x + box.width / 2 - panel.x - panel.width / 2) < 2,
        JSON.stringify([box, panel]),
      );
      return panel;
    }
    let panel = await open();
    // The last command stays reachable while the input keeps its place.
    await page.keyboard.press("ArrowUp");
    const last = palette.getByRole("option").last();
    assert.equal(await last.getAttribute("aria-selected"), "true");
    const row = await last.boundingBox();
    assert(row.y + row.height <= panel.y + panel.height);
    assert((await input.boundingBox()).y >= panel.y);
    await page.keyboard.press("Escape");
    await palette.waitFor({ state: "hidden" });
    assert.equal(await focused(trigger), true);

    // A press on the backdrop closes the palette without reaching the files.
    panel = await open();
    await page.mouse.click(panel.x + 20, panel.y + panel.height - 30);
    await palette.waitFor({ state: "hidden" });
    assert.equal(await focused(trigger), true);
    assert.deepEqual(await page.evaluate(() => window.opened), []);
    assert.equal(await root.locator("dialog,.shade").count(), 0);

    // The host page stays usable; pressing it closes the palette.
    await open();
    await page.locator("#host").click();
    await palette.waitFor({ state: "hidden" });
    assert.equal(await page.evaluate(() => window.hostClicks), 1);

    // Leaving with Tab closes it too.
    await open();
    const stops = [];
    // Firefox can also stop on a scroll container inside the palette.
    while (stops.length < 4 && (await palette.isVisible())) {
      await page.keyboard.press("Shift+Tab");
      stops.push(
        await page.evaluate(() =>
          document.activeElement?.outerHTML.slice(0, 80),
        ),
      );
    }
    assert.equal(await palette.count(), 0, JSON.stringify(stops));

    // Commands still run and open their own dialogs.
    await open();
    await input.fill("Appearance");
    await page.keyboard.press("Enter");
    await page.getByRole("dialog", { name: "Appearance" }).waitFor();
    await page.keyboard.press("Escape");

    // With part of the panel scrolled away, it uses the visible part.
    await trigger.focus();
    await page.evaluate(() =>
      window.scrollTo(
        0,
        document.querySelector(".h2fb").getBoundingClientRect().top +
          scrollY +
          80,
      ),
    );
    const scrolled = await page.evaluate(() => scrollY);
    await root
      .locator(".card")
      .first()
      .evaluate((card) => card.focus({ preventScroll: true }));
    await page.keyboard.press("Control+k");
    await palette.waitFor();
    assert.equal(await page.evaluate(() => scrollY), scrolled);
    const box = await palette.boundingBox();
    panel = await root.boundingBox();
    assert(box.y >= 0 && box.y + box.height <= panel.y + panel.height);
  },
);

await scenario(
  "popovers and the palette stay open under StrictMode in development",
  `root.render(<StrictMode><FileBrowser initialFiles={files} height={480}/></StrictMode>);`,
  async (page, root, button) => {
    const dialog = root.locator("dialog[open]");
    for (const name of ["Actions for Photos", "Command palette"])
      for (let i = 0; i < 3; i++) {
        await button(name).click();
        await dialog.waitFor();
        // Two frames let a wrongly queued close render.
        await page.evaluate(
          () =>
            new Promise((done) =>
              requestAnimationFrame(() => requestAnimationFrame(done)),
            ),
        );
        assert.equal(await dialog.count(), 1, name);
        await page.keyboard.press("Escape");
        await dialog.waitFor({ state: "detached" });
      }
  },
  { dev: true },
);
