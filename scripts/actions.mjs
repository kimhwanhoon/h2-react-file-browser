import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";

const only = process.env.H2_TEST_CASE;
const run = (name) => !only || only === name;

if (run("trash"))
  await scenario(
    "Trash opens folders, restores one file and deletes for good",
    `const list=[...files,{id:"d",name:"Deep",folder:true,parent:"folder",date:1},{id:"e",name:"Echo.txt",parent:"d",date:1},{id:"f",name:"Other.jpg",parent:"folder",date:1}];
window.events=[];root.render(<FileBrowser initialFiles={list} height={640} onFileAction={a=>window.events.push([a.type,...a.ids].join())}/>);`,
    async (page, root, button) => {
      const item = (id) => root.locator(`main [data-entry="${id}"]`);
      const place = (name) =>
        root.locator("nav").getByRole("button", { name, exact: true }).click();
      for (const id of ["folder", "a"])
        await item(id).locator(".check").click();
      await page.keyboard.press("Delete");
      await item("a").waitFor({ state: "detached" });
      await place("Trash");
      await item("folder").locator("button").first().click();
      await item("c").waitFor();
      assert.equal(await item("e").count(), 0);
      assert.equal(await item("a").count(), 0);
      await item("d").locator("button").first().click();
      await item("e").waitFor();
      assert.equal(await root.locator("h1").innerText(), "Deep");
      await root
        .locator(".path")
        .getByRole("button", { name: "Photos", exact: true })
        .click();
      // One file leaves the folder, which stays in Trash with the rest.
      await item("c").locator(".check").click();
      await button("Restore").click();
      await item("c").waitFor({ state: "detached" });
      await item("f").waitFor();
      await place("All files");
      await item("c").waitFor();
      assert.equal(await item("folder").count(), 0);
      await place("Trash");
      await item("a").locator(".check").click();
      await page.keyboard.press("Delete");
      const dialog = root.locator("dialog");
      await dialog.getByRole("button", { name: "Cancel" }).click();
      await item("a").waitFor();
      await page.keyboard.press("Delete");
      await dialog.getByRole("button", { name: "Delete permanently" }).click();
      await item("a").waitFor({ state: "detached" });
      assert.equal(await button("Undo last change").isDisabled(), true);
      await button("Empty Trash").click();
      await dialog.getByRole("button", { name: "Delete permanently" }).click();
      await root.getByText("Trash is empty").waitFor();
      assert.equal(await button("Empty Trash").isDisabled(), true);
      assert.deepEqual(await page.evaluate(() => window.events), [
        "trash,folder,a,c,d,e,f",
        "restore,c",
        "delete,a",
        "delete,folder,d,e,f",
      ]);
    },
  );

if (run("host-trash"))
  await scenario(
    "a host can keep people from emptying Trash",
    `root.render(<FileBrowser features={{emptyTrash:false}} height={640} initialFiles={[...files,{id:"gone",name:"Gone.txt",parent:"root",date:1,deleted:true,trashRoot:"gone"}]}/>);`,
    async (page, root, button) => {
      await root.locator("nav").getByRole("button", { name: "Trash" }).click();
      await root.locator('[data-entry="gone"] .check').click();
      await page.keyboard.press("Delete");
      assert.equal(await root.locator("dialog").count(), 0);
      assert.equal(await button("Empty Trash").count(), 0);
      assert.equal(await button("Delete permanently").count(), 0);
      await button("Restore").waitFor();
    },
  );

if (run("several"))
  await scenario(
    "several files and folders share favorites, tags, colors and downloads",
    `window.events=[];window.downloads=[];const list=[...files.map(f=>f.id==="c"?{...f,size:2048}:f),{id:"locked",name:"Contract.pdf",parent:"root",date:0,size:1}];
function App(){const [items,set]=useState(list);return <FileBrowser files={items} onFilesChange={set} height={640} onDownload={rows=>window.downloads.push(rows.map(x=>x.id).join())}
 getPermissions={x=>({delete:x.id!=="locked"})} onFileAction={a=>window.events.push([a.type,a.star??a.tag??a.color,...a.ids].join())}/>}root.render(<App/>);`,
    async (page, root, button) => {
      const item = (id) => root.locator(`main [data-entry="${id}"]`);
      const menu = async (id, name) => {
        await item(id).click({ button: "right" });
        await root.locator("dialog").getByRole("button", { name }).click();
      };
      for (const id of ["folder", "a"])
        await item(id).locator(".check").click();
      const bar = root.locator(".selection");
      assert.match(await bar.innerText(), /2 selected\s*· 2\.0 KB/);
      await bar.getByRole("button", { name: "Download" }).click();
      await menu("a", "Add to favorites");
      await item("folder").locator(".gold").waitFor();
      await menu("a", "Remove from favorites");
      await menu("a", "Change tag");
      await root
        .locator("dialog")
        .getByRole("button", { name: "Approved" })
        .click();
      await root
        .locator("aside")
        .getByRole("button", { name: "Approved" })
        .click();
      await item("folder").waitFor();
      await item("a").waitFor();
      await menu("folder", "Change color");
      await root
        .locator("dialog")
        .getByRole("button", { name: "Violet" })
        .click();
      await item("folder").locator(".folder-art.violet").waitFor();
      await root
        .locator("nav")
        .getByRole("button", { name: "All files" })
        .click();
      // Delete stays visible and says what prevents it.
      for (const id of ["a", "locked"])
        await item(id).locator(".check").click();
      const blocked = bar.getByRole("button", { name: "Delete" });
      assert.equal(await blocked.getAttribute("aria-disabled"), "true");
      await blocked.click({ force: true });
      await root
        .locator(".toast", {
          hasText: "“Contract.pdf” is protected and cannot be deleted.",
        })
        .waitFor();
      assert.deepEqual(await page.evaluate(() => window.downloads), [
        "folder,a",
      ]);
      assert.deepEqual(await page.evaluate(() => window.events), [
        "favorite,true,folder,a",
        "favorite,false,folder,a",
        "tag,1,folder,a",
        "color,violet,folder",
      ]);
    },
  );

if (run("add"))
  await scenario(
    "folders without the add permission take nothing in",
    `window.actions=0;const list=[...files,{id:"open",name:"Open",folder:true,parent:"root",date:0}];
root.render(<FileBrowser initialFiles={list} height={640} onFileAction={()=>window.actions++} getPermissions={x=>({add:x.id!=="folder"})}/>);`,
    async (page, root, button) => {
      const item = (id) => root.locator(`main [data-entry="${id}"]`);
      const drop = (selector, over) =>
        page.evaluate(
          ([selector, over]) => {
            const data = new DataTransfer();
            data.items.add(new File(["x"], "New.txt"));
            const node = document.querySelector(selector);
            const fire = (type) =>
              node.dispatchEvent(
                new DragEvent(type, {
                  bubbles: true,
                  cancelable: true,
                  dataTransfer: data,
                }),
              );
            fire("dragover");
            const marked = !!document.querySelector(over);
            return marked;
          },
          [selector, over],
        );
      const target = (id) => `main [data-entry="${id}"]`;
      assert.equal(await drop(target("folder"), ".over,.dropzone"), false);
      assert.equal(await drop(target("open"), ".over"), true);
      await item("a").locator(".check").click();
      await button("Move").click();
      const dialog = root.locator("dialog");
      assert(await dialog.getByRole("button", { name: "Photos" }).isDisabled());
      assert.equal(
        await dialog.getByRole("button", { name: "Open" }).isDisabled(),
        false,
      );
      await page.keyboard.press("Escape");
      await button("Copy").click();
      await item("folder").locator("button").first().click();
      await item("c").waitFor();
      for (const name of ["New folder", "Upload", "Paste"])
        assert.equal(await button(name).count(), 0, name);
      await page.keyboard.press("Control+v");
      assert.equal(await page.evaluate(() => window.actions), 0);
    },
  );
