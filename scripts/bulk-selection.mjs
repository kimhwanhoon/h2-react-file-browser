import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";

const only = process.env.H2_TEST_CASE;
const selection = (root) =>
  root
    .locator("main .picked")
    .evaluateAll((nodes) => nodes.map((node) => node.dataset.entry).sort());

if (!only || only === "columns")
  await scenario(
    "column view selects within one pane",
    `window.actions=[];
const list=[...files,{id:"deep",name:"Deep",folder:true,parent:"folder",date:1},
 ...["x1","x2","x3"].map((id,i)=>({id,name:id+".txt",parent:"deep",date:9-i}))];
root.render(<FileBrowser files={list} defaultView="columns" height={600} onFileAction={a=>window.actions.push({type:a.type,ids:a.ids})}/>);`,
    async (page, root, button) => {
      const row = (id) => root.locator(`[data-entry="${id}"]`);
      await row("folder").locator(".branch-name").click();
      await row("deep").locator(".branch-name").click();
      await row("x3").waitFor();
      await page.keyboard.press("Control+a");
      assert.deepEqual(await selection(root), ["x1", "x2", "x3"]);
      await button("Clear selection").click();
      // An anchor in another pane does not start a range across panes.
      await row("a").locator(".check").click();
      await row("x2")
        .locator(".check")
        .click({ modifiers: ["Shift"] });
      assert.deepEqual(await selection(root), ["x2"]);
      await row("x3")
        .locator(".check")
        .click({ modifiers: ["Shift"] });
      assert.deepEqual(await selection(root), ["x2", "x3"]);
      await root.locator(".heading").click({ button: "right" });
      await root
        .getByRole("dialog")
        .getByRole("button", { name: "Select all" })
        .click();
      assert.deepEqual(await selection(root), ["x1", "x2", "x3"]);
      await page.keyboard.press("Delete");
      assert.deepEqual(await page.evaluate(() => window.actions), [
        { type: "trash", ids: ["x1", "x2", "x3"] },
      ]);
    },
  );

if (!only || only === "pages")
  await scenario(
    "bulk actions include selected entries from other pages",
    `window.actions=[];window.custom=[];
const folder=files[0];
const all=[folder,...["p1a","p1b","p2a","p2b"].map((id,i)=>({id,name:id+".txt",parent:"root",date:9-i}))];
function App(){
 const [page,setPage]=useState(1);const [mode,setMode]=useState("trash");const [access,setAccess]=useState();
 const [listen,setListen]=useState(true);
 window.set={setPage,setMode,setAccess:v=>setAccess(()=>v),setListen};
 return <FileBrowser files={all.filter(f=>f.folder||f.id.startsWith("p"+page))} selectionScope="dataset" selectionEntries={all}
  pagination={{page,hasMore:page===1,onRequest:r=>setPage(r.page)}} height={680} bulkRename deleteMode={mode} getPermissions={access}
  toolbar={{actions:()=>[{id:"x",label:"Export",onSelect:c=>window.custom.push([...c.ids])}]}}
  onFileAction={listen?a=>{window.actions.push({type:a.type,ids:[...a.ids].sort(),requested:a.requestedIds&&[...a.requestedIds].sort(),
   names:a.names&&Object.fromEntries(a.names),next:a.nextFiles.map(f=>[f.id,f.parent,f.name,!!f.deleted])})}:undefined}/>;
}root.render(<App/>);`,
    async (page, root, button) => {
      const last = () => page.evaluate(() => window.actions.at(-1));
      const check = (id) => root.locator(`[data-entry="${id}"] .check`);
      const picked = ["p1a", "p1b", "p2a"];
      async function pick() {
        await page.evaluate(() => window.set.setPage(1));
        await check("p1a").click();
        await check("p1b").click();
        await button("Next page").click();
        await check("p2a").click();
        await root.locator(".selection").getByText("3 selected").waitFor();
      }
      await pick();
      await button("Export").click();
      assert.deepEqual(await page.evaluate(() => window.custom), [picked]);

      await page.keyboard.press("Delete");
      let action = await last();
      assert.equal(action.type, "trash");
      assert.deepEqual(action.ids, picked);
      assert.deepEqual(action.next.map(([id]) => id).sort(), [
        "folder",
        "p1a",
        "p1b",
        "p2a",
        "p2b",
      ]);

      await root
        .locator(".selection")
        .getByRole("button", { name: "Move", exact: true })
        .click();
      await root.locator("dialog .menu").getByText("Photos").click();
      action = await last();
      assert.equal(action.type, "move");
      assert.deepEqual(action.ids, picked);

      await button("Rename multiple items").click();
      await root.locator("dialog").getByLabel("Prefix").fill("N-");
      await root.locator("dialog .primary").click();
      action = await last();
      assert.equal(action.type, "bulkRename");
      assert.deepEqual(action.names, {
        p1a: "N-p1a.txt",
        p1b: "N-p1b.txt",
        p2a: "N-p2a.txt",
      });

      // The clipboard survives another page and pastes every copied entry.
      await page.keyboard.press("Control+c");
      await button("Previous page").click();
      await check("p1a").waitFor();
      await root.locator(".clipboard").getByText("3").waitFor();
      await button("Paste").click();
      action = await last();
      assert.equal(action.type, "copy");
      assert.equal(action.ids.length, 3);
      // Unchanged entries from other pages stay out of the proposed files.
      assert.equal(action.next.length, 6);

      await page.evaluate(() => window.set.setMode("permanent"));
      await pick();
      await button("Delete permanently").click();
      await root
        .locator("dialog")
        .getByRole("button", { name: "Delete permanently" })
        .click();
      action = await last();
      assert.equal(action.type, "delete");
      assert.deepEqual(action.ids, picked);
      assert.deepEqual(action.requested, picked);
      assert.deepEqual(action.next.map(([id]) => id).sort(), ["folder", "p2b"]);

      // Without onFileAction the host could not learn about off-page deletions.
      await page.evaluate(() => window.set.setListen(false));
      await button("Delete permanently").waitFor({ state: "detached" });
      await page.evaluate(() => {
        window.set.setListen(true);
        window.set.setAccess((item) => ({ delete: item.id !== "p1a" }));
      });
      await root.locator(".selection").getByText("3 selected").waitFor();
      assert.equal(
        await button("Delete permanently").getAttribute("aria-disabled"),
        "true",
      );
    },
  );

if (!only || only === "marquee")
  await scenario(
    "marquee covers virtual folders and files",
    `const rows=[...Array.from({length:250},(_,i)=>({id:"d"+i,name:"d"+i,folder:true,parent:"root",date:999-i})),
 ...Array.from({length:250},(_,i)=>({id:"f"+i,name:"f"+i+".txt",parent:"root",date:999-i}))];
function App(){const [dir,setDir]=useState("ltr");window.setDir=setDir;return <FileBrowser initialFiles={rows} direction={dir} height={760}/>}
root.render(<App/>);`,
    async (page, root) => {
      async function drag(first, last) {
        const a = await root.locator(`[data-entry="${first}"]`).boundingBox();
        const b = await root.locator(`[data-entry="${last}"]`).boundingBox();
        // Start in the gap above the first row and stop inside the last card.
        const rtl = a.x > b.x;
        await page.mouse.move(rtl ? a.x + a.width - 4 : a.x + 4, a.y - 5);
        await page.mouse.down();
        await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, {
          steps: 4,
        });
        await page.mouse.up();
      }
      await drag("d0", "d1");
      assert.deepEqual(await selection(root), ["d0", "d1"]);
      await page.evaluate(() => window.setDir("rtl"));
      await page.locator('.h2fb[dir="rtl"]').waitFor();
      await drag("d0", "d1");
      assert.deepEqual(await selection(root), ["d0", "d1"]);
      await page.evaluate(() => window.setDir("ltr"));
      await page.locator('.h2fb[dir="ltr"]').waitFor();
      await root
        .locator(".grid.windowed")
        .evaluate((node) => node.scrollIntoView({ block: "start" }));
      await root.locator("main").evaluate((node) => (node.scrollTop -= 40));
      await root.locator('[data-entry="f1"]').waitFor();
      await drag("f0", "f1");
      assert.deepEqual(await selection(root), ["f0", "f1"]);
    },
  );

if (!only || only === "lazy")
  await scenario(
    "lazy children load once across interruptions",
    `let loads=0;window.loads=()=>loads;
const start=files.slice(0,2);
function App(){
 const [rows,setRows]=useState(start);const [extra,setExtra]=useState({});
 window.setExtra=setExtra;window.setRows=setRows;window.rows=()=>rows.map(f=>f.id);window.start=start;
 const [ref]=useState(()=>({current:null}));window.api=ref;
 return <FileBrowser ref={ref} files={rows} onFilesChange={setRows} height={600} {...extra}
  lazyFolders={{canLoad:f=>f.id==="folder",load:async f=>{loads++;return ["k1","k2"].map(id=>({id,name:id+".txt",parent:f.id,date:1}))},
  onLoaded:(_,children)=>setRows(old=>[...old,...children])}}/>;
}root.render(<App/>);`,
    async (page, root, button) => {
      const go = (id) =>
        // The panel refuses to navigate until the last change is rendered.
        page.waitForFunction((id) => window.api.current.navigateTo(id), id);
      const state = () =>
        page.evaluate(() => ({ loads: window.loads(), rows: window.rows() }));
      const loaded = { loads: 1, rows: ["folder", "a", "k1", "k2"] };
      const files = root.locator("main [data-entry]");
      async function reopen() {
        await go("root");
        await go("folder");
        await root.locator('[data-entry="k1"]').first().waitFor();
        assert.equal(await files.count(), 2);
      }
      await go("folder");
      await root.locator('[data-entry="k1"]').waitFor();
      for (const change of [{ status: "loading" }, { disabled: true }]) {
        await page.evaluate((extra) => window.setExtra(extra), change);
        await page
          .locator('.h2fb:is([aria-busy="true"], [aria-disabled="true"])')
          .waitFor();
        await page.evaluate(() => window.setExtra({}));
        await page.locator(".h2fb main").waitFor();
        await reopen();
        assert.deepEqual(await state(), loaded);
      }
      await go("root");
      await root.locator('[data-entry="folder"] .check').click();
      await button("Delete").click();
      await go("trash");
      await root.locator('[data-entry="folder"] .check').click();
      await root
        .locator(".selection")
        .getByRole("button", { name: "Restore" })
        .click();
      await reopen();
      assert.deepEqual(await state(), loaded);
      // A refetch that drops the loaded children makes them load again.
      await go("root");
      await page.evaluate(() => window.setExtra({ status: "loading" }));
      await page.locator('.h2fb[aria-busy="true"]').waitFor();
      await page.evaluate(() => window.setRows(window.start));
      await page.evaluate(() => window.setExtra({}));
      await reopen();
      assert.deepEqual(await state(), { ...loaded, loads: 2 });
    },
  );
