import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";

const only = process.env.H2_TEST_CASE;
const run = (name) => !only || only === name;

if (run("headless"))
  await scenario(
    "headless actions edit files and say why one was refused",
    `import {useHeadlessFileBrowser} from "h2-react-file-browser/headless";
window.types=[];
function Host(){
 const f=useHeadlessFileBrowser({initialFiles:files,defaultSort:"name",defaultSelectedIds:["b"],onFileAction:a=>window.types.push(a.type)});
 window.f=f;return <div className="h2fb">{f.state.entries.map(x=>x.id).join()}</div>;
}root.render(<Host/>);`,
    async (page, root) => {
      // One call per render, as from separate clicks.
      const act = (name, ...args) =>
        page.evaluate(
          async ([name, args]) => {
            const result = window.f.actions[name](...args);
            await new Promise((done) => setTimeout(done, 30));
            return result;
          },
          [name, args],
        );
      const shown = () => root.innerText();
      const state = () =>
        page.evaluate(() => {
          const { sort, canUndo, canRedo, selectedIds } = window.f.state;
          return { sort, canUndo, canRedo, selectedIds };
        });
      const yes = { accepted: true };
      const no = { accepted: false };
      assert.equal(await shown(), "folder,a,b");
      assert.deepEqual(await state(), {
        sort: "name",
        canUndo: false,
        canRedo: false,
        selectedIds: ["b"],
      });
      assert.equal(await act("sort", "name-desc"), true);
      assert.equal(await shown(), "folder,b,a");
      assert.equal(await act("sort", "color"), false);
      assert.deepEqual(await act("move", ["a"], "folder"), yes);
      assert.equal(await shown(), "folder,b");
      assert.deepEqual(await act("move", ["folder"], "folder"), {
        accepted: false,
        message: "Choose a folder outside the selected folders.",
      });
      assert.deepEqual(await act("move", ["b"], "nowhere"), {
        accepted: false,
        message: "Not allowed",
      });
      assert.deepEqual(await act("move", ["missing"], "folder"), no);
      assert.equal(await act("undo"), true);
      assert.equal(await shown(), "folder,b,a");
      assert.equal(await act("redo"), true);
      assert.equal(await act("undo"), true);
      assert.deepEqual(await act("copy", ["a"], "folder"), yes);
      assert.deepEqual(await act("tag", ["a", "b"], 1), yes);
      assert.deepEqual(await act("tag", ["a", "b"], 1), no);
      assert.deepEqual(await act("favorite", ["a"]), yes);
      assert.deepEqual(await act("favorite", ["a", "b"], false), yes);
      assert.deepEqual(await act("restore", ["a"]), no);
      assert.deepEqual(await act("trash", ["a"]), yes);
      assert.deepEqual(await act("trash", ["a"]), no);
      assert.equal(await shown(), "folder,b");
      assert.deepEqual(await act("restore", ["a"]), yes);
      assert.equal(await shown(), "folder,b,a");
      const uploads = await page.evaluate(async () => {
        const file = (name) => new File(["x"], name, { type: "text/plain" });
        const first = window.f.actions.upload([file("new.txt")], "folder");
        const second = window.f.actions.upload([file("late.txt")]);
        await new Promise((done) => setTimeout(done, 30));
        return [first, second, window.f.state.folderId];
      });
      assert.deepEqual(uploads, [yes, no, "root"]);
      assert.deepEqual(await act("createFolder", "Inside", "folder"), yes);
      assert.deepEqual(await act("createFolder", "Inside", "folder"), {
        accepted: false,
        message: "That name is already in use.",
      });
      await act("navigateTo", "folder");
      assert.equal((await shown()).split(",").length, 4);
      assert.deepEqual(await page.evaluate(() => window.types), [
        ..."move undo redo undo copy tag favorite favorite trash restore".split(
          " ",
        ),
        "import",
        "create",
      ]);
    },
  );

if (run("ref"))
  await scenario(
    "the ref uploads, creates folders, undoes and shows messages",
    `const panel={current:null};window.panel=panel;
root.render(<FileBrowser ref={panel} initialFiles={files} defaultFolderId="folder" defaultSort="name" defaultSelectedIds={["c"]} height={600}/>);
window.locked={current:null};const other=document.body.appendChild(document.createElement("div"));
createRoot(other).render(<FileBrowser ref={window.locked} initialFiles={files} readOnly height={300}/>);`,
    async (page, root) => {
      await root.getByRole("heading", { name: "Photos" }).waitFor();
      await root.locator(".selection").getByText("1 selected").waitFor();
      assert.equal(
        await root.getByRole("combobox", { name: "Sort by" }).inputValue(),
        "name",
      );
      const added = await page.evaluate(() =>
        window.panel.current.upload([new File(["x"], "new.txt")]),
      );
      assert.equal(added, true);
      await root.locator("main").getByText("new.txt").first().waitFor();
      const call = (name, ...args) =>
        page.evaluate(
          ([name, args]) => window.panel.current[name](...args),
          [name, args],
        );
      assert.equal(await call("undo"), true);
      await root
        .locator("main")
        .getByText("new.txt")
        .waitFor({ state: "detached" });
      assert.equal(await call("undo"), false);
      assert.equal(await call("createFolder", "Photos", "root"), false);
      await root
        .locator(".toast", { hasText: "That name is already in use." })
        .waitFor();
      assert.equal(await call("createFolder", "Trips", "root"), true);
      await root.locator(".folder-tree").getByText("Trips").waitFor();
      await root.getByRole("heading", { name: "Photos" }).waitFor();
      // The last of two navigations in one tick wins, also back to the start.
      await page.evaluate(() => {
        window.panel.current.navigateTo("root");
        window.panel.current.navigateTo("folder");
      });
      await page.waitForTimeout(100);
      assert.equal(await root.locator("h1").innerText(), "Photos");
      assert.equal(await call("notify", "Saved to the server"), true);
      await root
        .locator(".toast", { hasText: "Saved to the server" })
        .waitFor();
      assert.deepEqual(
        await page.evaluate(() => {
          const panel = window.locked.current;
          return [
            panel.upload([new File(["x"], "no.txt")]),
            panel.createFolder("No"),
            panel.undo(),
          ];
        }),
        [false, false, false],
      );
    },
  );

if (run("open-folder"))
  await scenario(
    "a folder picker confirms the open folder and the root",
    `window.picked=[];const pick=list=>window.picked.push(list.map(x=>x.id).join());
root.render(<FileBrowser mode="picker" selectionMode="folder" initialFiles={files} pickerActions={{openFolder:true}} onConfirm={pick} height={600}/>);
const other=document.body.appendChild(document.createElement("div"));
createRoot(other).render(<FileBrowser mode="picker" selectionMode="folder" initialFiles={files} onConfirm={pick} height={400}/>);`,
    async (page, root, button) => {
      await button("Select “All files”").click();
      await root.locator('main [data-entry="folder"] .check').click();
      await button("Select").click();
      await root.locator('main [data-entry="folder"] .check').click();
      await root.locator('main [data-entry="folder"] button').first().click();
      await button("Select “Photos”").click();
      assert.deepEqual(await page.evaluate(() => window.picked), [
        "root",
        "folder",
        "folder",
      ]);
      const plain = page.locator(".h2fb").nth(1);
      assert.equal(
        await plain
          .getByRole("button", { name: "Select", exact: true })
          .isDisabled(),
        true,
      );
    },
  );

if (run("picker-uploads"))
  await scenario(
    "picked uploads stay readable after the picker closes",
    `function Host(){const [open,setOpen]=useState(true);
return open?<FileBrowser mode="picker" initialFiles={files} pickerActions={{upload:true}} height={600}
 onConfirm={(list,{uploads})=>{window.result={url:list[0].url,name:uploads.get(list[0].id).name,size:uploads.size};setOpen(false)}}/>:<p className="closed">Closed</p>}
root.render(<Host/>);`,
    async (page, root, button) => {
      await root
        .locator("input[type=file]")
        .first()
        .setInputFiles({
          name: "note.txt",
          mimeType: "text/plain",
          buffer: Buffer.from("kept"),
        });
      const row = root.locator("main [data-entry]", { hasText: "note" });
      await row.locator(".check").click();
      await button("Select").click();
      await page.locator(".closed").waitFor();
      const { url, ...rest } = await page.evaluate(() => window.result);
      assert.deepEqual(rest, { name: "note.txt", size: 1 });
      assert.equal(
        await page.evaluate(
          (url) =>
            fetch(url).then(
              (r) => r.text(),
              () => "revoked",
            ),
          url,
        ),
        "kept",
      );
    },
  );
