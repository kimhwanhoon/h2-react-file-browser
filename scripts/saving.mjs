import assert from "node:assert/strict";
import { scenario, settled } from "./scenario.mjs";

const only = process.env.H2_TEST_CASE;
const run = (name) => !only || only === name;

// The host answers when the test calls settle(ok), oldest request first.
const slowHost = `
const requests=[];window.settle=ok=>{const r=requests.shift();ok?r.resolve():r.reject(Error("offline"))};
window.events=[];`;

if (run("saving"))
  await scenario(
    "edits show as saving, report a failure and keep each other",
    `import {applyFileAction} from "h2-react-file-browser";${slowHost}
function App(){const [items,setItems]=useState(files);window.items=items;
return <FileBrowser files={items} height={640} onFileAction={async a=>{
 window.events.push(a.type+":"+a.ids);
 await new Promise((resolve,reject)=>requests.push({resolve,reject}));
 setItems(now=>applyFileAction(now,a));}}/>}
root.render(<App/>);`,
    async (page, root, button) => {
      const item = (id) => root.locator(`main [data-entry="${id}"]`);
      const rename = async (id, name) => {
        await item(id).click({ button: "right" });
        await button("Rename").click();
        await root.locator(".name-field input").fill(name);
        await page.keyboard.press("Enter");
        await root.locator(".name-field").waitFor({ state: "detached" });
      };
      const trash = async (id) => {
        await item(id).locator(".check").click();
        await page.keyboard.press("Delete");
      };
      await rename("a", "Draft.txt");
      await root.locator('[data-entry="a"][aria-busy="true"]').waitFor();
      await root.getByText("Saving 1 item…").waitFor();
      // Another entry can change meanwhile. This one has to wait.
      await trash("b");
      await root.getByText("Saving 2 items…").waitFor();
      await trash("a");
      await root.getByText("The last change is still being saved.").waitFor();
      await page.evaluate(() => (window.settle(true), window.settle(true)));
      await item("b").waitFor({ state: "detached" });
      await root.locator("[data-saving]").waitFor({ state: "detached" });
      await item("a").getByText("Draft").waitFor();
      const saved = await page.evaluate(() => window.items);
      assert.equal(saved.find((x) => x.id === "a").name, "Draft.txt");
      assert.equal(saved.find((x) => x.id === "b").deleted, true);
      assert.deepEqual(await page.evaluate(() => window.events), [
        "rename:a",
        "trash:b",
      ]);
      await rename("a", "Lost.txt");
      await root.locator("[data-saving]").waitFor();
      await page.evaluate(() => window.settle(false));
      await root.getByText("The change was not saved. Try again.").waitFor();
      assert.equal(await root.locator("[data-saving]").count(), 0);
      await item("a").getByText("Draft").waitFor();
    },
  );

if (run("local"))
  await scenario(
    "a rejected request is reported without a controlled host",
    `root.render(<FileBrowser initialFiles={files} height={640} onFileAction={()=>Promise.reject(Error("offline"))}/>);`,
    async (page, root) => {
      await root.locator('main [data-entry="a"] .check').click();
      await page.keyboard.press("Delete");
      await root.getByText("The change was not saved. Try again.").waitFor();
      assert.equal(await root.locator("[data-saving]").count(), 0);
    },
  );

// Only the open folder's children and its ancestors are in files.
if (run("folders"))
  await scenario(
    "cut and copied entries outlive a source folder that is not in files",
    `import {applyFileAction} from "h2-react-file-browser";
let all=[{id:"one",name:"One",folder:true,parent:"root",date:1},{id:"two",name:"Two",folder:true,parent:"root",date:1},
{id:"x",name:"X.txt",parent:"one",date:1},{id:"y",name:"Y.txt",parent:"one",date:1},{id:"z",name:"Z.txt",parent:"two",date:1}];
window.events=[];
function App(){const [place,setPlace]=useState("root");const [,draw]=useState(0);
window.drop=id=>{all=all.filter(x=>x.id!==id);draw(n=>n+1)};
const files=all.filter(x=>x.parent===place||x.id===place);
return <FileBrowser files={files} currentFolderId={place} onFolderChange={setPlace} height={640}
 getPermissions={()=>({})} onFileAction={a=>{window.events.push([a.type,a.ids.length,a.nextFiles.length].join());all=applyFileAction(all,a);window.all=all;draw(n=>n+1)}}/>}
root.render(<App/>);`,
    async (page, root, button) => {
      const item = (id) => root.locator(`main [data-entry="${id}"]`);
      const home = () => button("All files").first().click();
      const enter = async (id, child) => {
        await item(id).locator("button").first().click();
        await item(child).waitFor();
      };
      await enter("one", "x");
      await item("x").locator(".check").click();
      await page.keyboard.press("ControlOrMeta+x");
      await home();
      await enter("two", "z");
      await page.keyboard.press("ControlOrMeta+v");
      await item("x").waitFor();
      await settled(page);
      assert.equal(await root.locator(".clipboard").count(), 0);
      await item("x").locator(".check").click();
      await page.keyboard.press("ControlOrMeta+c");
      await home();
      await enter("one", "y");
      await page.keyboard.press("ControlOrMeta+v");
      await root.locator("main").getByText("X.txt").waitFor();
      assert.deepEqual(await page.evaluate(() => window.events), [
        "move,1,3",
        "copy,1,3",
      ]);
      assert.deepEqual(
        await page.evaluate(() =>
          window.all.filter((x) => x.name === "X.txt").map((x) => x.parent),
        ),
        ["two", "one"],
      );
      // An entry the host removes from the open folder leaves the clipboard.
      await item("y").locator(".check").click();
      await page.keyboard.press("ControlOrMeta+x");
      await root.locator(".clipboard").waitFor();
      await page.evaluate(() => window.drop("y"));
      await root.locator(".clipboard").waitFor({ state: "detached" });
    },
  );

if (run("ancestors"))
  await scenario(
    "an edit leaves entries without their folder alone and development warns",
    `const list=[{id:"a",name:"Alpha.txt",parent:"root",date:1},{id:"lost",name:"Alpha.txt",parent:"away",date:1},{id:"b",name:"Beta.txt",parent:"away",date:1}];
window.warnings=[];const warn=console.warn;console.warn=(...a)=>{window.warnings.push(a.join(" "));warn(...a)};
window.actions=[];root.render(<FileBrowser files={list} height={640} onFileAction={a=>{window.actions.push(a)}}/>);`,
    async (page, root) => {
      const rows = root.locator("main [data-entry]");
      await rows.nth(2).waitFor();
      for (const id of ["a", "lost"]) {
        await root.locator(`main [data-entry="${id}"] .check`).click();
        await page.keyboard.press("Delete");
      }
      const actions = await page.evaluate(() =>
        window.actions.map((a) =>
          a.nextFiles.map((x) => [x.id, x.name, x.parent, !!x.deleted].join()),
        ),
      );
      assert.deepEqual(actions[0], [
        "a,Alpha.txt,root,true",
        "lost,Alpha.txt,away,false",
        "b,Beta.txt,away,false",
      ]);
      const warnings = (await page.evaluate(() => window.warnings)).filter(
        (x) => x.startsWith("H2"),
      );
      assert.equal(warnings.length, 1);
      assert.match(warnings[0], /"away" of "lost"/);
    },
    { dev: true },
  );
