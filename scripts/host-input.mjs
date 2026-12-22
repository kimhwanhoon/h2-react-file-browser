import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";

const only = process.env.H2_TEST_CASE;
const inPanel = (page) =>
  page.evaluate(
    () => !!document.activeElement?.closest(".h2fb") && document.hasFocus(),
  );

if (!only || only === "bad-data")
  await scenario(
    "invalid dates and names do not take the host app down",
    `const bad=[...files,{id:"nan",name:"Nan.txt",parent:"root",date:NaN},{id:"iso",name:"Iso.txt",parent:"root",date:"2026-01-01"},
 {id:"none",name:"None.txt",parent:"root"},{id:"huge",name:"Huge.txt",parent:"root",date:1e20},{id:"noname",parent:"root",date:5}];
root.render(<><p id="host">Host</p>{["grid","list","columns"].map(view=><FileBrowser key={view} files={bad} defaultView={view} detailsPanel height={500}/>)}</>);`,
    async (page) => {
      await page.locator("#host").waitFor();
      for (const id of ["nan", "iso", "none", "huge", "noname", "a"])
        assert.equal(await page.locator(`[data-entry="${id}"]`).count(), 3, id);
      const search = page.getByPlaceholder("Search files").first();
      await search.fill("iso");
      await page.locator(".h2fb").first().getByText("Iso.txt").waitFor();
    },
  );

if (!only || only === "focus")
  await scenario(
    "focus stays in the panel after the focused control leaves",
    `window.actions=[];root.render(<><button id="outside">Host</button><FileBrowser files={files} height={600} onFileAction={a=>window.actions.push([a.type,a.ids,a.targetId])}/></>);`,
    async (page, root, button) => {
      for (const open of ["mouse", "Enter"]) {
        await root.locator('[data-entry="a"] .check').click();
        await page.keyboard.press("Control+x");
        const card = root.locator('[data-entry="folder"] > button').first();
        if (open === "mouse") await card.click();
        else {
          await card.focus();
          await page.keyboard.press("Enter");
        }
        await root.getByRole("heading", { name: "Photos" }).waitFor();
        assert(await inPanel(page), open);
        await page.keyboard.press("Control+v");
        assert.deepEqual(await page.evaluate(() => window.actions.pop()), [
          "move",
          ["a"],
          "folder",
        ]);
        await page.keyboard.press("Alt+ArrowLeft");
        await root.locator('[data-entry="a"]').waitFor();
        assert(await inPanel(page), "back");
      }
      await root.getByPlaceholder("Search files").fill("alp");
      await page.keyboard.press("Escape");
      assert(await inPanel(page), "search");
      await page.keyboard.press("Control+a");
      await button("Clear selection").click();
      assert(await inPanel(page), "clear selection");
      // Focus elsewhere on the page is never taken.
      await page.locator("#outside").focus();
      await page.evaluate(() => document.activeElement.blur());
      await page.keyboard.press("Control+a");
      assert.equal(await inPanel(page), false);
    },
  );

if (!only || only === "escape")
  for (const picker of [false, true])
    await scenario(
      `Escape closes one layer at a time${picker ? " in a picker" : ""}`,
      `window.canceled=0;
function Native(){const [open,set]=useState(true);return open?<dialog id="host" style={{width:1100}} ref={el=>{if(el&&!el.open)el.showModal()}} onCancel={e=>{if(e.target===e.currentTarget)set(false)}} onKeyDown={e=>{if(e.key==="Escape")window.reached++}}>
 <FileBrowser files={files} settings={{}} height={560} ${picker ? 'mode="picker" onCancel={()=>{window.canceled++;set(false)}}' : ""}/></dialog>:<p id="closed">Closed</p>}
window.reached=0;window.prevented=[];
document.addEventListener("keydown",e=>{if(e.key==="Escape")window.prevented.push(e.defaultPrevented)},true);
root.render(<Native/>);`,
      async (page, root, button) => {
        const esc = async () => {
          await page.evaluate(() => (window.prevented = []));
          await page.keyboard.press("Escape");
          assert.deepEqual(await page.evaluate(() => window.prevented), [true]);
          assert.equal(await page.locator("#host").count(), 1);
          assert.equal(await page.evaluate(() => window.reached), 0);
        };
        const card = root.locator('[data-entry="a"] .card');
        await root.getByPlaceholder("Search files").fill("alp");
        await esc();
        await root.getByRole("button", { name: /^Settings/ }).click();
        await root.locator("dialog").waitFor();
        await esc();
        await root.locator("dialog").waitFor({ state: "detached" });
        if (!picker) {
          await card.focus();
          await page.keyboard.press("Space");
          await root.locator(".quick-dialog").waitFor();
          await esc();
          await root.locator(".quick-dialog").waitFor({ state: "detached" });
          await card.click({ button: "right" });
          await root.locator(".actions-dialog").waitFor();
          await esc();
          await root.locator(".actions-dialog").waitFor({ state: "detached" });
          await card.focus();
          await card.click();
          await root.locator(".lightbox").waitFor();
          await esc();
          await card.waitFor();
          await root.locator('[data-entry="a"] .check').click();
          await esc();
          assert.equal(await root.locator(".picked").count(), 0);
          await page.keyboard.press("Escape");
        } else {
          await card.click();
          await page.keyboard.press("Escape");
        }
        await page.locator("#closed").waitFor();
        assert.equal(
          await page.evaluate(() => window.canceled),
          picker ? 1 : 0,
        );
      },
    );

if (!only || only === "drop")
  await scenario(
    "dropped files go to the folder under the pointer",
    `window.actions=[];const note=a=>window.actions.push([a.type,a.parentId]);
root.render(<><p id="outside">Host</p><FileBrowser files={files} height={600} onFileAction={note}/><FileBrowser initialFiles={files} height={500}/></>);
window.fire=(type,selector,related)=>{const data=new DataTransfer();data.items.add(new File(["x"],"New.txt",{type:"text/plain"}));
 const el=document.querySelector(selector);el.dispatchEvent(new DragEvent(type,{bubbles:true,cancelable:true,dataTransfer:data,relatedTarget:related?document.querySelector(related):null}));}`,
    async (page, root) => {
      const fire = (...args) =>
        page.evaluate((args) => window.fire(...args), args);
      const card = 'main [data-entry="folder"]';
      await fire("dragover", "main .heading");
      await root.locator(".drop").waitFor();
      await fire("dragleave", "main .heading", "main .file-head");
      assert.equal(await root.locator(".drop").count(), 1);
      await fire("dragleave", "main .heading", "#outside");
      await root.locator(".drop").waitFor({ state: "detached" });

      await fire("dragover", "main .heading");
      await root.locator(".drop").waitFor();
      await fire("dragover", card);
      await root.locator(".drop").waitFor({ state: "detached" });
      await root.locator(".folder-card.over").waitFor();
      await fire("drop", card);
      await page.waitForFunction(() => window.actions.length === 1);
      assert.equal(await root.locator(".over").count(), 0);
      await fire("drop", "aside .tree-line");
      await page.waitForFunction(() => window.actions.length === 2);
      await fire("drop", "main .heading");
      await page.waitForFunction(() => window.actions.length === 3);
      assert.deepEqual(await page.evaluate(() => window.actions), [
        ["import", "folder"],
        ["import", "folder"],
        ["import", "root"],
      ]);

      // A local browser keeps the open folder and adds the file to the target.
      const local = page.locator(".h2fb").last();
      await fire("drop", ".h2fb + .h2fb " + card);
      await local.getByText("2 files").first().waitFor();
      assert.equal(await local.locator('[data-entry="a"]').count(), 1);
    },
  );
