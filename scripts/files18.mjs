import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";
const only = process.argv[2];

if (!only || only === "intake")
  await scenario(
    "folder chooser and drop preserve accepted paths in a host proposal",
    `window.proposals=[]; window.rejected=[];
function Host() {
 const [data,set]=useState(files);
 return <FileBrowser files={data} height={670}
   uploadOptions={{allowFolders:true,preserveStructure:true,accept:[".txt"],maxFiles:2}}
   onUploadRejected={rows=>window.rejected.push(rows.map(r=>r.reason))}
   onFileAction={a=>{if(a.type==="import"){window.proposals.push(a.uploads.map(x=>[x.file.name,x.relativePath,x.originalRelativePath,x.entryId]));set(a.nextFiles)}}}/>;
}root.render(<Host/>);`,
    async (page, root, button) => {
      await root.locator("input[webkitdirectory]").evaluate((input) => {
        const batch = new DataTransfer();
        for (const [name, path] of [
          ["safe.txt", "Photos/drafts/safe.txt"],
          ["bad.txt", "Photos/../bad.txt"],
          ["ok.txt", "Photos/drafts/ok.txt"],
          ["extra.txt", "Photos/extra.txt"],
        ]) {
          const file = new File(["sample"], name);
          Object.defineProperty(file, "webkitRelativePath", { value: path });
          batch.items.add(file);
        }
        input.files = batch.files;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      });
      const first = await page.evaluate(() => window.proposals[0]);
      assert.deepEqual(
        first.map(([name, path, original]) => [name, path, original]),
        [
          ["safe.txt", "Photos (2)/drafts/safe.txt", "Photos/drafts/safe.txt"],
          ["ok.txt", "Photos (2)/drafts/ok.txt", "Photos/drafts/ok.txt"],
        ],
      );
      assert.deepEqual(await page.evaluate(() => window.rejected), [
        ["folder", "count"],
      ]);
      await root.evaluate((node) => {
        const file = new File(["data"], "Drop.txt");
        const leaf = { isFile: true, name: file.name, file: (ok) => ok(file) };
        const directory = (name, child) => ({
          isDirectory: true,
          name,
          createReader() {
            let read = false;
            return {
              readEntries: (ok) => {
                ok(read ? [] : [child]);
                read = true;
              },
            };
          },
        });
        const entry = directory("Photos", directory("Inner", leaf));
        const event = new Event("drop", { bubbles: true, cancelable: true });
        Object.defineProperty(event, "dataTransfer", {
          value: {
            items: [
              {
                kind: "file",
                webkitGetAsEntry: () => entry,
                getAsFile: () => null,
              },
            ],
            files: [],
          },
        });
        node.dispatchEvent(event);
      });
      await page.waitForFunction(() => window.proposals.length === 2);
      assert.deepEqual(
        await page.evaluate(() => window.proposals[1][0].slice(1, 3)),
        ["Photos (3)/Inner/Drop.txt", "Photos/Inner/Drop.txt"],
      );
      await root
        .locator("main")
        .getByRole("button", { name: /^Photos \(3\)/ })
        .click();
      await root
        .locator("main")
        .getByRole("button", { name: /^Inner/ })
        .click();
      await root.locator("main").getByText("Drop.txt").waitFor();
    },
  );

if (!only || only === "selection")
  await scenario(
    "dataset selection crosses pages and folders and drops removed entries",
    `window.accepted=[];
function App(){
 const [page,setPage]=useState(1);
 const [catalog,setCatalog]=useState(files);
 const [dataset,setDataset]=useState("a");
 window.remove=()=>setCatalog(list=>list.filter(f=>f.id!=="a"));
 window.changeDataset=()=>setDataset("b");
 return <FileBrowser datasetKey={dataset} files={catalog.filter(f=>page===1?f.id!=="b":f.id!=="a")}
   selectionEntries={catalog} selectionScope="dataset" mode="picker" multiple maxSelection={2} height={680}
   pagination={{page,hasMore:page===1,onRequest:r=>setPage(r.page)}} onConfirm={list=>window.accepted.push(list.map(f=>f.id))}/>;
}root.render(<App/>);`,
    async (page, root, button) => {
      await root.locator('[data-entry="a"] .card').click();
      await button("Next page").click();
      await root.locator('[data-entry="b"] .card').click();
      await button("Select").click();
      assert.deepEqual(await page.evaluate(() => window.accepted.at(-1)), [
        "a",
        "b",
      ]);
      await root
        .locator("main")
        .getByRole("button", { name: /^Photos/ })
        .click();
      await root.getByRole("heading", { name: "Photos" }).waitFor();
      await button("Select").click();
      assert.deepEqual(await page.evaluate(() => window.accepted.at(-1)), [
        "a",
        "b",
      ]);
      await page.evaluate(() => window.remove());
      await root.locator(".picker-footer").getByText("1 selected").waitFor();
      await button("Select").click();
      assert.deepEqual(await page.evaluate(() => window.accepted.at(-1)), [
        "b",
      ]);
      await page.evaluate(() => window.changeDataset());
      await root.locator(".picker-footer button.primary:disabled").waitFor();
    },
  );

if (!only || only === "basket")
  await scenario(
    "basket reviews multiple locations and only confirms remaining entries",
    `window.accepted=[];
root.render(<FileBrowser files={files} height={680} mode="picker" multiple maxSelection={2}
 selectionScope="dataset" selectionBasket onConfirm={items=>window.accepted.push(items.map(f=>f.id))}/>);`,
    async (page, root, button) => {
      await root.locator('[data-entry="a"] .card').click();
      await root
        .locator("main")
        .getByRole("button", { name: /^Photos/ })
        .click();
      await root.locator('[data-entry="c"] .card').click();
      await button("Selection basket").click();
      const basket = root.getByRole("dialog", { name: "Selection basket" });
      await basket.getByRole("status").getByText("2 selected").waitFor();
      await basket.getByText("Child.jpg").waitFor();
      await basket.getByText("Photos", { exact: true }).waitFor();
      await basket
        .getByRole("button", { name: "Remove Alpha.txt from selection" })
        .click();
      await basket.getByText("1 selected").waitFor();
      await basket.getByRole("button", { name: "Select", exact: true }).click();
      assert.deepEqual(await page.evaluate(() => window.accepted), [["c"]]);
      await basket.waitFor({ state: "hidden" });
      assert.equal(
        await button("Selection basket").evaluate(
          (el) => el === document.activeElement,
        ),
        true,
      );
    },
  );

if (!only || only === "save")
  await scenario(
    "save as sends explicit host validation and replacement requests",
    `window.requests=[];
root.render(<form onSubmit={e=>{e.preventDefault();window.hostSubmitted=true}}><FileBrowser files={files} height={680}
 saveAs={{defaultName:"Alpha.txt",allowOverwrite:true,validate:r=>r.name==="Denied.txt"?"Choose another name":undefined,
 onSave:async r=>{window.requests.push(r);if(r.name==="Fail.txt")return "Host could not save"}}}/></form>);`,
    async (page, root, button) => {
      await button("Save as").click();
      const dialog = root.getByRole("dialog", { name: "Save as" });
      const name = dialog.getByLabel("Name", { exact: true });
      await name.press("Enter");
      assert.deepEqual(await page.evaluate(() => window.requests), []);
      await dialog.getByLabel("Replace existing file").check();
      await button("Save").click();
      await dialog.waitFor({ state: "hidden" });
      assert.deepEqual(await page.evaluate(() => window.requests), [
        { folderId: "root", name: "Alpha.txt", replaceId: "a" },
      ]);
      await button("Save as").click();
      await dialog.getByLabel("Save to folder").selectOption("folder");
      await name.fill("Denied.txt");
      await name.press("Enter");
      await dialog
        .getByRole("alert")
        .getByText("Choose another name")
        .waitFor();
      await name.fill("Fail.txt");
      await name.press("Enter");
      await dialog
        .getByRole("alert")
        .getByText("Host could not save")
        .waitFor();
      await name.fill("Ok.txt");
      await name.press("Enter");
      await dialog.waitFor({ state: "hidden" });
      assert.deepEqual(await page.evaluate(() => window.requests.at(-1)), {
        folderId: "folder",
        name: "Ok.txt",
      });
      assert.equal(await page.evaluate(() => !!window.hostSubmitted), false);
    },
  );

if (!only || only === "clipboard")
  await scenario(
    "clipboard actions use host links and recover when clipboard access fails",
    `window.clip=[]; window.deny=false;
 Object.defineProperty(navigator,"clipboard",{value:{writeText:async text=>{if(window.deny)throw Error();window.clip.push(text)}}});
 root.render(<FileBrowser files={files} readOnly height={680} getPermissions={item=>({copy:item.id!=="a"})}
 copyDetails={{getLink:item=>"https://example.test/files/"+item.id}}/>);`,
    async (page, root, button) => {
      await root.locator('[data-entry="a"] .card').click({ button: "right" });
      assert.equal(await button("Copy file details").count(), 0);
      await page.keyboard.press("Escape");
      await root
        .locator("main")
        .getByRole("button", { name: /^Photos/ })
        .click();
      await root.locator('[data-entry="c"] .card').click({ button: "right" });
      await button("Copy file details").click();
      await button("Copy paths").click();
      await root.getByRole("status").getByText("Copied to clipboard").waitFor();
      await button("Copy links").click();
      assert.deepEqual(await page.evaluate(() => window.clip), [
        "Photos/Child.jpg",
        "https://example.test/files/c",
      ]);
      await page.evaluate(() => (window.deny = true));
      await button("Copy names").click();
      const text = root.getByRole("textbox", { name: "Copy file details" });
      await text.waitFor();
      assert.equal(await text.inputValue(), "Child.jpg");
    },
  );

if (!only || only === "searches")
  await scenario(
    "saved searches restore a query and filters across a preferences remount",
    `const data={};
 const preferences={key:"searches",storage:{getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v,removeItem:k=>delete data[k]}};
 function App(){const [n,set]=useState(0);window.remount=()=>set(n+1);return <FileBrowser key={n} files={files} height={680} filters
  savedSearches preferences={preferences}/>;}
 root.render(<App/>);`,
    async (page, root, button) => {
      const search = root.getByRole("textbox", { name: "Search files" });
      await search.fill("Beta");
      await button("Filters").click();
      await root.getByLabel("File type").selectOption("image");
      await button("Apply filters").click();
      await button("Saved searches").click();
      const dialog = root.getByRole("dialog", { name: "Saved searches" });
      await dialog.getByLabel("Name", { exact: true }).fill("Review images");
      await button("Save current search").click();
      await dialog
        .getByRole("button", { name: "Review images", exact: true })
        .waitFor();
      await page.keyboard.press("Escape");
      await page.evaluate(() => window.remount());
      await root.locator('.search input[value=""]').waitFor();
      await button("Saved searches").click();
      await dialog
        .getByRole("button", { name: "Review images", exact: true })
        .click();
      assert.equal(await search.inputValue(), "Beta");
      await root.locator(".filter-chip").getByText("Images").waitFor();
      await button("Saved searches").click();
      await dialog
        .getByRole("button", { name: "Remove saved search Review images" })
        .click();
      assert.equal(
        await dialog
          .getByRole("button", { name: "Review images", exact: true })
          .count(),
        0,
      );
    },
  );

if (!only || only === "conflicts")
  await scenario(
    "duplicate conflicts submit ordered decisions and keep host errors editable",
    `window.calls=[];
 function Host(){
   const [items,set]=useState([
    {id:"a",name:"Alpha.txt",description:"A file already exists",choices:[{id:"keep",label:"Keep both"},{id:"replace",label:"Replace",disabled:true}]},
    {id:"b",name:"Beta.png",choices:[{id:"skip",label:"Skip"},{id:"replace",label:"Replace"}]}]);
   return <FileBrowser files={files} height={680} conflicts={{items,onResolve:async d=>{
     window.calls.push(d); if(d[1].choice==="replace")return "File changed on host";set([]);
   }}}/>;
 }root.render(<Host/>);`,
    async (page, root, button) => {
      await button("Review file conflicts").click();
      const dialog = root.getByRole("dialog", {
        name: "Review file conflicts",
      });
      await dialog.getByText("A file already exists").waitFor();
      const apply = button("Apply decisions");
      assert(await apply.isDisabled());
      const first = dialog.getByLabel("Resolution for Alpha.txt");
      assert(await first.locator('option[value="replace"]').isDisabled());
      await first.selectOption("keep");
      assert(await apply.isDisabled());
      const second = dialog.getByLabel("Resolution for Beta.png");
      await second.selectOption("replace");
      await apply.click();
      await dialog
        .getByRole("alert")
        .getByText("File changed on host")
        .waitFor();
      await second.selectOption("skip");
      await apply.click();
      await dialog.waitFor({ state: "hidden" });
      assert.deepEqual(await page.evaluate(() => window.calls.at(-1)), [
        { id: "a", choice: "keep" },
        { id: "b", choice: "skip" },
      ]);
      assert.equal(await button("Review file conflicts").count(), 0);
    },
  );

if (!only || only === "scale")
  await scenario(
    "folder cards, tree and RTL columns window 1,000 and 10,000 entries",
    `const make=n=>Array.from({length:n},(_,i)=>({id:"d"+i,parent:"root",name:"Folder "+String(i).padStart(5,"0"),date:n-i,folder:true}));
function Host(){
 const [count,countTo]=useState(1000);
 const [view,setView]=useState("grid");
 window.size=n=>{window.measureStart=performance.now();countTo(n);setView("grid")};
 window.view=v=>{window.measureStart=performance.now();setView(v)};
 const [selection,setSelection]=useState([]);
 const files=React.useMemo(()=>make(count),[count]);
 return <FileBrowser files={files} height={780} direction="rtl" view={view} sort="name" selectedIds={selection}
 onSelectionChange={setSelection} onFileAction={action=>{window.move=action}}/>;
}
root.render(<Host/>);
import * as React from "react";`,
    async (page, root, button) => {
      for (const count of [1000, 10000]) {
        const atEnd = "Folder " + String(count - 1).padStart(5, "0");
        await page.evaluate((n) => window.size(n), count);
        const folders = root.locator(".folders.windowed");
        await folders.waitFor();
        await folders.locator(".folder-card > button").first().press("Home");
        const tree = root.locator(".windowed-tree");
        const stats = {
          count,
          gridMs: await page.evaluate(() =>
            Math.round(performance.now() - window.measureStart),
          ),
          cards: await folders.locator(".folder-card").count(),
          tree: await tree.locator(".tree-line").count(),
        };
        assert(stats.cards > 0 && stats.cards < 100);
        assert(stats.tree > 0 && stats.tree < 100);
        await folders.locator(".folder-card > button").first().press("End");
        await folders
          .locator("button:focus")
          .filter({ hasText: atEnd })
          .waitFor();
        await page.keyboard.press("Enter");

        await root.getByRole("heading", { name: atEnd, level: 1 }).waitFor();
        await button("Back").click();
        await root
          .getByRole("heading", { name: "All files", level: 1 })
          .waitFor();
        await page.waitForFunction(
          () => document.querySelector(".library main").scrollTop > 1000,
        );
        await tree.locator(".tree-name").first().press("End");

        await tree
          .getByRole("button", { name: atEnd, exact: true })
          .and(tree.locator(":focus"))
          .waitFor();
        await tree.locator(".tree-name:focus").press("Home");
        await tree
          .getByRole("button", { name: "Folder 00000", exact: true })
          .and(tree.locator(":focus"))
          .waitFor();

        await page.evaluate(() => window.view("columns"));
        const columns = root.locator(".pane");
        const branch = columns.first().locator(".windowed-branch");
        await branch.waitFor();
        const mounted = await branch.locator(".branch-row").count();
        assert(mounted > 0 && mounted < 100);
        await branch.locator(".branch-name").first().press("End");
        const last = branch
          .locator(".branch-name:focus")
          .filter({ hasText: atEnd });
        await last.waitFor();
        await last.press("ArrowLeft");
        await columns.nth(1).locator(".pane-empty:focus").waitFor();
        await page.keyboard.press("ArrowRight");
        await last.waitFor();
        assert.equal(await last.getAttribute("aria-current"), "location");
        await button("Back").click();
        await root
          .getByRole("heading", { name: "All files", level: 1 })
          .waitFor();
        await branch.locator(".branch-name").first().press("Home");
        const move = await branch.evaluate((node) => {
          const [source, target] = node.querySelectorAll(".branch-row");
          if (!source || !target) return null;
          const dt = new DataTransfer();
          source.dispatchEvent(
            new DragEvent("dragstart", {
              dataTransfer: dt,
              bubbles: true,
              cancelable: true,
            }),
          );
          target.dispatchEvent(
            new DragEvent("drop", {
              dataTransfer: dt,
              bubbles: true,
              cancelable: true,
            }),
          );
          return [source.dataset.entry, target.dataset.entry];
        });
        assert.deepEqual(
          await page.evaluate(() => [
            window.move?.ids[0],
            window.move?.targetId,
          ]),
          move,
        );
        console.log("Virtualized surfaces", { ...stats, column: mounted });
      }
    },
  );
