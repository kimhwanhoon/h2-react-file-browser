import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";

const only = process.env.H2_TEST_CASE;
const run = (name) => !only || only === name;
// Playwright's WebKit follows the macOS setting that skips buttons on Tab.
const tab = process.platform === "darwin" ? "Alt+Tab" : "Tab";
const focused = (page) =>
  page.evaluate(() => {
    const cell = document.activeElement.closest("main [data-entry]");
    return cell ? cell.dataset.entry : null;
  });

if (run("arrows"))
  await scenario(
    "arrow keys cross a small folder and Tab leaves it after one entry",
    `const list=Array.from({length:20},(_,i)=>({id:"f"+i,name:"File "+String(i).padStart(2,"0")+".txt",parent:"root",date:1}));
root.render(<><FileBrowser initialFiles={list} defaultSort="name" height={600}/><button id="after">After</button></>);`,
    async (page, root, button) => {
      const key = async (name) => {
        await page.keyboard.press(name);
        return focused(page);
      };
      const engine = page.context().browser().browserType().name();
      const next = engine === "webkit" ? tab : "Tab";
      for (const view of ["Grid view", "List view"]) {
        await button(view).click();
        await root
          .locator('main [data-entry="f0"] :is(.card,.row-name)')
          .focus();
        const columns = await page.evaluate(() => {
          const tops = [...document.querySelectorAll("main [data-entry]")].map(
            (x) => x.offsetTop,
          );
          return tops.filter((top) => top === tops[0]).length;
        });
        assert.equal(await key("ArrowDown"), "f" + columns);
        assert.equal(await key("ArrowUp"), "f0");
        if (columns > 1) assert.equal(await key("ArrowRight"), "f1");
        assert.equal(await key("End"), "f19");
        const visible = await page.evaluate(() => {
          const row = document.activeElement.getBoundingClientRect();
          const area = document.querySelector("main").getBoundingClientRect();
          return row.top >= area.top - 1 && row.top < area.bottom;
        });
        assert.equal(visible, true);
        assert.equal(await key("Home"), "f0");
        await key("End");
        // The checkbox and menu of this entry, then out of the list.
        const stops = [];
        for (let i = 0; i < 4; i++) stops.push(await key(next));
        assert.equal(stops.at(-1), null, view + stops);
        assert.ok(stops.every((id) => id === null || id === "f19"));
        // Coming back lands on the same entry.
        const back = next.replace("Tab", "Shift+Tab");
        while ((await key(back)) === null);
        assert.equal(await focused(page), "f19");
      }
      assert.equal(
        await page.evaluate(
          () =>
            new Set(
              [...document.querySelectorAll("main [data-entry] button")]
                .filter((x) => x.tabIndex === 0)
                .map((x) => x.closest("[data-entry]").dataset.entry),
            ).size,
        ),
        1,
      );
      await button("Column view").click();
      await root.locator('main [data-entry="f3"] .branch-name').focus();
      assert.equal(await key("ArrowDown"), "f4");
      assert.equal(
        await root
          .locator('main [data-entry="f0"] .branch-name')
          .evaluate((x) => x.tabIndex),
        -1,
      );
    },
  );

const deep = `const deep=Array.from({length:8},(_,i)=>({id:"d"+i,name:"Level "+(i+1),folder:true,parent:i?"d"+(i-1):"root",date:1}));`;
if (run("path"))
  await scenario(
    "a long path keeps one line and lists its middle in a menu",
    `${deep}function Host(){const [width,setWidth]=useState(1200);window.setWidth=setWidth;return <div style={{width}}><FileBrowser initialFiles={deep} defaultFolderId="d7" height={600}/></div>}
root.render(<Host/>);`,
    async (page, root, button) => {
      const path = root.locator(".path");
      const crumbs = () => path.locator(":scope > button").allInnerTexts();
      const height = async () => (await path.boundingBox()).height;
      assert.equal((await crumbs()).length, 8);
      const line = await height();
      await page.evaluate(() => window.setWidth(560));
      await button("Folders above").waitFor();
      assert.deepEqual(
        (await crumbs()).map((x) => x.trim()),
        ["All files", "…", "Level 7"],
      );
      assert.ok((await height()) <= line + 4);
      await button("Folders above").click();
      const menu = root.locator("dialog .menu button");
      assert.equal(await menu.count(), 6);
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await root.getByRole("heading", { name: "Level 2" }).waitFor();
      assert.equal(await button("Folders above").count(), 0);
      await page.evaluate(() => window.setWidth(1200));
      assert.equal((await crumbs()).length, 2);
      await page.evaluate(() => window.setWidth(300));
      await button("Folders above").waitFor();
      assert.ok((await height()) <= line + 4);
    },
  );

const many = `const many=[...Array.from({length:10000},(_,i)=>({id:"b"+i,name:"Box "+i,folder:true,parent:"root",date:0})),...files];
window.actions=[];root.render(<FileBrowser initialFiles={many} height={640} onFileAction={a=>window.actions.push([a.type,a.targetId].join())}/>);`;
if (run("move"))
  await scenario(
    "the Move list mounts what is in view of 10,000 folders",
    many,
    async (page, root, button) => {
      await root.getByPlaceholder("Search files").fill("Alpha");
      await root.locator('main [data-entry="a"] .check').click();
      await button("Move").click();
      const rows = root.locator("dialog [data-window-index]");
      await rows.first().waitFor();
      assert.ok((await rows.count()) < 60);
      const at = () =>
        page.evaluate(() => document.activeElement.textContent.trim());
      // All files holds the entry already.
      await page.keyboard.press("ArrowDown");
      assert.equal(await at(), "Box 0");
      await root.locator("dialog button").last().focus();
      await page.keyboard.press("End");
      await page.waitForFunction(
        () => document.activeElement.textContent.trim() === "Photos",
      );
      await page.keyboard.press("ArrowUp");
      await page.waitForFunction(
        () => document.activeElement.textContent.trim() === "Box 9999",
      );
      await root.getByRole("searchbox", { name: "Find a folder" }).fill("9998");
      await page.keyboard.press("Enter");
      await root.locator("dialog").waitFor({ state: "detached" });
      assert.deepEqual(await page.evaluate(() => window.actions), [
        "move,b9998",
      ]);
    },
  );

if (run("organize"))
  await scenario(
    "Organize mounts the target cards in view of 10,000 folders",
    many,
    async (page, root, button) => {
      await root.locator('main [data-entry="a"]').waitFor();
      await button("Organize").click();
      const cards = root.locator(".targets .folder-card");
      await cards.first().waitFor();
      assert.ok((await cards.count()) < 60);
      await root.locator('.desk [data-entry="a"] .check').click();
      await cards.locator("button").first().focus();
      await page.keyboard.press("End");
      await page.waitForFunction(() =>
        document.activeElement.textContent.includes("Photos"),
      );
      await page.keyboard.press("Enter");
      assert.deepEqual(await page.evaluate(() => window.actions), [
        "move,folder",
      ]);
      await page.setViewportSize({ width: 390, height: 800 });
      await cards.first().waitFor();
      assert.ok((await cards.count()) < 60);
    },
  );
