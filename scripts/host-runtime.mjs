import assert from "node:assert/strict";
import { scenario, settled } from "./scenario.mjs";

const only = process.env.H2_TEST_CASE;
const run = (name) => !only || only === name;

if (run("activity"))
  await scenario(
    "hidden panels and Strict Mode keep uploads, media and lazy folders",
    `import {Activity} from "react";
window.calls=0;window.urls={};
const movie={id:"v",name:"Movie.mp4",parent:"root",date:5,mime:"video/mp4",url:"data:video/mp4;base64,AAAA"};
function App(){const [show,set]=useState(true);window.show=set;const [rows,setRows]=useState(files.slice(0,2));
 return <Activity mode={show?"visible":"hidden"}><FileBrowser height={500} initialFiles={[movie,...files]} onFilesChange={list=>window.urls=Object.fromEntries(list.map(f=>[f.name,f.url]))}
  renderers={{video:({item})=><i/>}}/><FileBrowser height={500} initialFiles={[movie]}/>
  <FileBrowser height={500} files={rows} lazyFolders={{canLoad:f=>!!f.folder,load:(f,signal)=>{window.calls++;return new Promise(ok=>{window.finish=()=>ok([{id:"k",name:"Kid.txt",parent:f.id,date:1}])})},onLoaded:(_,c)=>setRows(r=>[...r,...c])}}/></Activity>}
root.render(<StrictMode><App/></StrictMode>);`,
    async (page) => {
      const [first, media, lazy] = [0, 1, 2].map((i) =>
        page.locator(".h2fb").nth(i),
      );
      await first.locator("input[type=file]").setInputFiles({
        name: "New.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("kept"),
      });
      await first.getByText("New.txt").first().waitFor();
      const src = () =>
        media.locator(".stage video").evaluate((v) => v.getAttribute("src"));
      // The sample is not playable, so read src before its error replaces it.
      await media.evaluate((panel) => {
        panel.addEventListener("error", (e) => e.stopImmediatePropagation(), {
          capture: true,
        });
      });
      await media.locator('[data-entry="v"] .card').click();
      await media.locator(".stage video").waitFor({ state: "attached" });
      assert.match(await src(), /^data:video/);
      await lazy.locator('[data-entry="folder"] > button').first().click();
      await lazy.locator("main .folder-feedback").waitFor();
      await page.waitForFunction(() => window.calls === 1);
      await page.evaluate(() => window.show(false));
      await first.waitFor({ state: "hidden" });
      await page.evaluate(() => window.show(true));
      await first.waitFor();
      assert.match(await src(), /^data:video/);
      assert.equal(
        await page.evaluate(() =>
          fetch(window.urls["New.txt"]).then((r) => r.text()),
        ),
        "kept",
      );
      await page.waitForFunction(() => window.calls === 2);
      await page.evaluate(() => window.finish());
      await lazy.locator("main").getByText("Kid.txt").waitFor();
    },
    { dev: true },
  );

if (run("hydration"))
  await scenario(
    "server markup hydrates in another time zone and then applies preferences",
    `import {renderToString} from "react-dom/server";import {hydrateRoot} from "react-dom/client";
const late=[{id:"late",name:"Late.txt",parent:"root",date:Date.UTC(2026,0,1,23,30)}];
let server=true;const saved=JSON.stringify({version:1,theme:"dark",view:"list",locale:"ko"});
Object.defineProperty(window,"localStorage",{get(){if(server)throw Error("window is not defined");return {getItem:()=>saved,setItem(){},removeItem(){}}}});
const app=<><div className="dates"><FileBrowser files={late} defaultView="list" height={300}/></div><FileBrowser files={late} preferences={{key:"panel"}} height={300}/></>;
const box=document.createElement("div");document.body.append(box);
box.innerHTML=renderToString(app);window.server=box.textContent;
server=false;
window.problems=[];hydrateRoot(box,app,{onRecoverableError:e=>window.problems.push(String(e))});`,
    async (page) => {
      const date = page.locator(".dates .row .date");
      await date.filter({ hasText: "Jan 2, 2026" }).waitFor();
      assert.match(await page.evaluate(() => window.server), /Jan 1, 2026/);
      const saved = page.locator(".h2fb").nth(1);
      await page.waitForFunction(
        () => document.querySelectorAll(".h2fb")[1].dataset.theme === "dark",
      );
      assert.equal(await saved.getAttribute("lang"), "ko");
      assert.equal(await saved.locator(".rows").count(), 1);
      assert.deepEqual(await page.evaluate(() => window.problems), []);
    },
    { timezoneId: "Asia/Seoul" },
  );

if (run("loading"))
  await scenario(
    "a refetch with an empty list keeps the open folder",
    `window.places=[];
function App(){const [place,setPlace]=useState("folder");const [state,set]=useState({files,status:"ready"});
 window.set=(list,status)=>set({files:list,status});window.files=files;
 return <FileBrowser {...state} height={500} currentFolderId={place} onFolderChange={id=>{window.places.push(id);setPlace(id)}}/>}
root.render(<App/>);`,
    async (page, root) => {
      await root.getByText("Child.jpg").waitFor();
      await page.evaluate(() => window.set([], "loading"));
      await page.locator('.h2fb[aria-busy="true"]').waitFor();
      await page.evaluate(() => window.set(window.files.slice(1), "loading"));
      await page.evaluate(() => window.set(window.files, "ready"));
      await root.getByText("Child.jpg").waitFor();
      assert.deepEqual(await page.evaluate(() => window.places), []);
      // A folder that is still missing once the list is ready falls back.
      await page.evaluate(() => window.set([], "loading"));
      await page.evaluate(() => window.set(window.files.slice(1, 3), "ready"));
      await root.getByText("Alpha.txt").waitFor();
      assert.deepEqual(await page.evaluate(() => window.places), ["root"]);
    },
  );

if (run("form"))
  await scenario(
    "Enter in built-in controls never submits the host form",
    `window.submits=0;root.render(<form onSubmit={e=>{e.preventDefault();window.submits++}}><FileBrowser files={files} settings={{themeEditor:true,items:["theme","reduceMotion","thumbnailSize","themeEditor"]}} height={700}/><button>Save</button></form>);`,
    async (page, root) => {
      const enter = async (field) => {
        await field.focus();
        await page.keyboard.press("Enter");
        assert.equal(await page.evaluate(() => window.submits), 0);
      };
      await enter(root.locator(".thumb-size"));
      await root.getByRole("button", { name: /^Settings/ }).click();
      const inputs = root.locator("dialog input:visible");
      assert((await inputs.count()) >= 4);
      for (const field of await inputs.all())
        if ((await field.getAttribute("type")) !== "color") await enter(field);
      await page.keyboard.press("Escape");
      await root.locator("[data-entry] button").first().focus();
      await page.keyboard.press("Control+k");
      await root.getByRole("combobox", { name: "Find a command" }).fill("zzz");
      await enter(root.locator(".command-input input"));
    },
  );

if (run("download"))
  await scenario(
    "downloads from another origin open outside the host app",
    `const own=URL.createObjectURL(new Blob(["x"]));
root.render(<FileBrowser height={600} files={[{id:"far",name:"Far.txt",parent:"root",date:3,body:"x",url:"https://files.example/a.txt"},
 {id:"own",name:"Own.txt",parent:"root",date:2,body:"x",url:own}]}/>);`,
    async (page, root) => {
      for (const [id, target] of [
        ["far", "_blank"],
        ["own", null],
      ]) {
        await root.locator(`[data-entry="${id}"] .card`).click({
          button: "right",
        });
        const link = root.locator("dialog a[download]");
        await settled(page);
        assert.equal(await link.getAttribute("target"), target);
        await page.keyboard.press("Escape");
        await root.locator(`[data-entry="${id}"] .card`).click();
        assert.equal(
          await root.locator(".actions a[download]").getAttribute("target"),
          target,
        );
        await page.keyboard.press("Escape");
        await root.locator(".library").waitFor();
      }
    },
  );

if (run("intent"))
  await scenario(
    "a failure is reported after its dialog closed",
    `root.render(<FileBrowser files={files} height={600} saveAs={{defaultName:"New.txt",onSave:()=>new Promise((ok,fail)=>{window.fail=fail;window.answer=ok})}}/>);`,
    async (page, root, button) => {
      for (const [settle, text] of [
        ["window.answer('Quota exceeded')", "Quota exceeded"],
        ["window.fail(Error('500'))", /could not|try again/i],
      ]) {
        await button("Save as").click();
        await button("Save").click();
        await page.waitForFunction(() => !!window.answer);
        await page.keyboard.press("Escape");
        await root.locator("dialog").waitFor({ state: "detached" });
        await page.evaluate(settle);
        await root.locator(".toast").filter({ hasText: text }).waitFor();
        await page.evaluate(() => (window.answer = undefined));
        await root.locator(".toast").getByRole("button").last().click();
      }
    },
  );

if (run("headless"))
  await scenario(
    "headless actions in one tick do not lose changes",
    `import {useHeadlessFileBrowser} from "h2-react-file-browser/headless";
function App(){const b=useHeadlessFileBrowser({initialFiles:files});window.b=b;return <div className="h2fb" id="own">{b.state.entries.map(f=>f.name).join()}|{b.state.selectedIds.join()}</div>}
root.render(<App/>);`,
    async (page) => {
      await page.evaluate(() => {
        window.b.actions.toggleSelection("a");
        window.b.actions.toggleSelection("b");
      });
      await page.locator("#own").getByText("|a,b").waitFor();
      const results = await page.evaluate(() => [
        window.b.actions.createFolder("One"),
        window.b.actions.createFolder("Two"),
      ]);
      assert.deepEqual(results, [{ accepted: true }, { accepted: false }]);
      await page.waitForFunction(() =>
        window.b.state.entries.some((f) => f.name === "One"),
      );
      assert.deepEqual(
        await page.evaluate(() => window.b.actions.createFolder("Two")),
        { accepted: true },
      );
    },
  );
