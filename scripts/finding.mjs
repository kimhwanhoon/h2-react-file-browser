import assert from "node:assert/strict";
import { scenario, settled } from "./scenario.mjs";

const only = process.env.H2_TEST_CASE;
const run = (name) => !only || only === name;
const tree = `const nested=[{id:"trip",name:"Trip",folder:true,parent:"root",date:9},{id:"old",name:"Archive",folder:true,parent:"root",date:1},{id:"day",name:"Day 1",folder:true,parent:"trip",date:1},
 {id:"n1",name:"Notes.txt",parent:"root",date:5,size:10},{id:"n2",name:"Notes.txt",parent:"day",date:4,size:30},{id:"n3",name:"Notes.txt",parent:"old",date:3,size:20},{id:"z",name:"Zebra.txt",parent:"day",date:2,size:1}];`;
const names = (root, selector) =>
  root
    .locator(selector)
    .evaluateAll((nodes) => nodes.map((node) => node.dataset.entry));

if (run("location"))
  await scenario(
    "search results show their folder and open it",
    `${tree}window.scopes=[];root.render(<FileBrowser initialFiles={nested} height={640} onSearchScopeChange={x=>window.scopes.push(x)}/>);`,
    async (page, root, button) => {
      const search = root.getByPlaceholder("Search files");
      const rows = () => names(root, "main [data-entry]");
      await search.fill("notes");
      for (const view of ["Grid view", "List view", "Column view"]) {
        await button(view).click();
        await root
          .locator('[data-entry="n2"] .where', { hasText: "Trip / Day 1" })
          .waitFor();
        assert.equal(
          await root.locator('[data-entry="n1"] .where').innerText(),
          "All files",
        );
      }
      await button("Grid view").click();
      assert.equal(await button("Trip").count(), 1);
      await root.locator('[data-entry="n2"]').click({ button: "right" });
      await root
        .locator("dialog")
        .getByRole("button", { name: "Show in folder" })
        .click();
      await root.locator("h1", { hasText: "Day 1" }).waitFor();
      await root.locator('[data-entry="n2"].picked').waitFor();
      assert.deepEqual(await rows(), ["n2", "z"]);
      assert.equal(await root.locator(".where").count(), 0);
      await page.keyboard.press("Escape");
      await root
        .locator(".path")
        .getByRole("button", { name: "Trip", exact: true })
        .click();
      await search.fill("notes");
      assert.deepEqual(await rows(), ["n1", "n2", "n3"]);
      await root
        .getByRole("group", { name: "Search in" })
        .getByRole("button", { name: "Trip" })
        .click();
      assert.deepEqual(await rows(), ["n2"]);
      assert.deepEqual(await page.evaluate(() => window.scopes), ["folder"]);
    },
  );

if (run("sort"))
  await scenario(
    "headers reverse the order and folder lists are in name order",
    `${tree}window.sorts=[];root.render(<FileBrowser initialFiles={[...nested,...files]} defaultView="list" height={640} onSortChange={x=>window.sorts.push(x)}/>);`,
    async (page, root, button) => {
      const rows = () => names(root, "main .row[data-entry]");
      const head = (name) =>
        root.locator(".row.columns").getByRole("button", { name });
      assert.deepEqual(await rows(), ["n1", "a", "b"]);
      await head("Modified").click();
      assert.deepEqual(await rows(), ["b", "a", "n1"]);
      await head("Size").click();
      await head("Size").click();
      assert.deepEqual(await rows(), ["a", "b", "n1"]);
      await head("File name").click();
      await head("File name").click();
      assert.deepEqual(await rows(), ["n1", "b", "a"]);
      assert.deepEqual(await page.evaluate(() => window.sorts), [
        "oldest",
        "size",
        "smallest",
        "name",
        "name-desc",
      ]);
      assert.deepEqual(await root.locator(".tree-name").allInnerTexts(), [
        "Archive",
        "Photos",
        "Trip",
      ]);
      await root.locator('[data-entry="a"] .check').click();
      await button("Move").click();
      assert.deepEqual(
        await root.locator("dialog .menu button").allInnerTexts(),
        ["All files", "Archive", "Photos", "Trip", "Trip / Day 1"],
      );
    },
  );

if (run("options"))
  await scenario(
    "hosts define tags and limit Recent",
    `const many=Array.from({length:130},(_,i)=>({id:"m"+i,name:"M"+i+".txt",parent:"root",date:i,tag:i===0?7:undefined}));window.tags=[];
root.render(<><FileBrowser initialFiles={many} height={500} tags={[{id:7,label:"Urgent",color:"rgb(200, 0, 0)"},{id:2,label:"Later"}]} onFileAction={a=>window.tags.push(a.tag)}/>
<FileBrowser initialFiles={many} height={500} defaultView="list" recent={{limit:3}}/><FileBrowser initialFiles={many} height={500} currentFolderId="recent" recent={{days:1}}/></>);`,
    async (page, root) => {
      const tags = root.locator('aside section[aria-label="Tags"] button');
      assert.deepEqual(await tags.allInnerTexts(), ["Urgent", "Later"]);
      assert.equal(
        await tags
          .first()
          .locator(".dot")
          .evaluate((dot) => getComputedStyle(dot).backgroundColor),
        "rgb(200, 0, 0)",
      );
      await tags.first().click();
      await root.locator("h1", { hasText: "Urgent" }).waitFor();
      await root.locator('main [data-entry="m0"]').click({ button: "right" });
      const dialog = root.locator("dialog");
      await dialog.getByRole("button", { name: "Change tag" }).click();
      await dialog.getByRole("button", { name: "Later" }).click();
      assert.deepEqual(await page.evaluate(() => window.tags), [2]);
      await root.locator("nav").getByRole("button", { name: "Recent" }).click();
      await root.locator(".file-head small", { hasText: "100" }).waitFor();
      const second = page.locator(".h2fb").nth(1);
      await second
        .locator("nav")
        .getByRole("button", { name: "Recent" })
        .click();
      assert.deepEqual(await names(second, "main [data-entry]"), [
        "m129",
        "m128",
        "m127",
      ]);
      const third = page.locator(".h2fb").nth(2);
      assert.equal(await third.locator("main [data-entry]").count(), 0);
    },
  );

if (run("server"))
  await scenario(
    "server results keep their matches and order, and typing is one request",
    `${tree}window.searches=[];function App(){const [query,setQuery]=useState("");
return <FileBrowser initialFiles={nested} height={640} defaultView="list" searchQuery={query} searchDelay={250} searchResults={query?["z","n3","n1"]:undefined} onSearchChange={q=>{window.searches.push(q);setQuery(q)}}/>}root.render(<App/>);`,
    async (page, root) => {
      const search = root.getByPlaceholder("Search files");
      const rows = () => names(root, "main .row[data-entry]");
      // In one task, so a slow machine cannot pause between two letters.
      await search.evaluate((input) => {
        const { set } = Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        );
        for (let i = 1; i <= "report".length; i++) {
          set.call(input, "report".slice(0, i));
          input.dispatchEvent(new Event("input", { bubbles: true }));
        }
      });
      assert.equal(await search.inputValue(), "report");
      await root.locator('main [data-entry="z"]').waitFor();
      assert.deepEqual(await page.evaluate(() => window.searches), ["report"]);
      assert.deepEqual(await rows(), ["z", "n3", "n1"]);
      const sort = root.getByRole("combobox", { name: "Sort" });
      assert.equal(await sort.inputValue(), "relevance");
      await sort.selectOption("newest");
      assert.deepEqual(await rows(), ["n1", "n3", "z"]);
      await sort.selectOption("relevance");
      assert.deepEqual(await rows(), ["z", "n3", "n1"]);
      // Enter searches at once and Escape drops what was typed.
      await search.fill("other");
      await page.keyboard.press("Enter");
      assert.equal(await page.evaluate(() => window.searches.at(-1)), "other");
      await search.fill("never");
      await page.keyboard.press("Escape");
      assert.equal(await search.inputValue(), "");
      await page.waitForTimeout(350);
      assert.deepEqual(await page.evaluate(() => window.searches), [
        "report",
        "other",
        "",
      ]);
    },
  );

if (run("drag"))
  await scenario(
    "entries drop on the path, All files and columns, copy with Alt and open folders",
    `${tree}window.actions=[];window.drag=(type,from,to,options={})=>{window.data=type==="dragstart"?new DataTransfer():window.data;
document.querySelector(type==="dragstart"?from:to).dispatchEvent(new DragEvent(type,{bubbles:true,cancelable:true,dataTransfer:window.data,...options}));return document.querySelectorAll(".over").length};
root.render(<FileBrowser initialFiles={nested} height={640} onFileAction={a=>window.actions.push([a.type,a.targetId,...(a.type==="copy"?a.copies.keys():a.ids)].join())}/>);`,
    async (page, root, button) => {
      const drag = (from, to, options) =>
        page.evaluate(
          ([from, to, options]) => {
            window.drag("dragstart", from);
            const over = window.drag("dragover", from, to, options);
            window.drag("drop", from, to, options);
            return over;
          },
          [from, to, options],
        );
      const go = (name) =>
        root
          .locator("aside")
          .getByRole("button", { name, exact: true })
          .click();
      const entry = (id) => `main [data-entry="${id}"]`;
      // Hold over a closed folder in the tree.
      await page.evaluate(() => {
        window.drag("dragstart", 'main [data-entry="n1"]');
        window.drag("dragover", "", '.tree-line:has([aria-label="Trip"])');
      });
      await root.locator('.tree-name[aria-label="Day 1"]').waitFor();
      await go("Day 1");
      await root.locator(entry("n2")).waitFor();
      assert.equal(await drag(entry("n2"), ".path > button"), 1);
      await root.locator(entry("n2")).waitFor({ state: "detached" });
      assert.equal(
        await drag(entry("z"), 'aside button[aria-label="All files"]'),
        1,
      );
      await go("All files");
      await root.locator(entry("z")).waitFor();
      // Already there, or into itself.
      assert.equal(
        await drag(entry("z"), 'aside button[aria-label="All files"]'),
        0,
      );
      assert.equal(await drag(entry("trip"), entry("trip")), 0);
      assert.equal(await drag(entry("z"), entry("old"), { altKey: true }), 1);
      await root.locator(entry("z")).waitFor();
      await button("Column view").click();
      await root.locator(`${entry("trip")} .branch-name`).click();
      await root.locator(".pane").nth(1).waitFor();
      assert.equal(await drag(entry("n1"), ".pane:nth-child(2)"), 1);
      await root.locator(".pane").nth(1).locator('[data-entry="n1"]').waitFor();
      assert.deepEqual(await page.evaluate(() => window.actions), [
        "move,root,n2",
        "move,root,z",
        "copy,old,z",
        "move,trip,n1",
      ]);
    },
  );

if (run("destinations"))
  await scenario(
    "the Move list leaves out the folder itself and filters by name",
    `${tree}const more=Array.from({length:12},(_,i)=>({id:"x"+i,name:"Box "+i,folder:true,parent:"root",date:0}));window.moved=[];
root.render(<form onSubmit={e=>{e.preventDefault();window.moved.push("submit")}}><FileBrowser initialFiles={[...nested,...more]} height={640} onFileAction={a=>window.moved.push(a.targetId)}/></form>);`,
    async (page, root) => {
      await root.locator('main [data-entry="trip"]').click({ button: "right" });
      const dialog = root.locator("dialog");
      await dialog.getByRole("button", { name: "Move", exact: true }).click();
      const list = dialog.locator(".menu button");
      await settled(page);
      assert.equal(await list.count(), 14);
      assert.equal(await dialog.getByText("Trip").count(), 0);
      assert(await list.first().isDisabled());
      await dialog.getByLabel("Find a folder").fill("box 11");
      assert.deepEqual(await list.allInnerTexts(), ["Box 11"]);
      await page.keyboard.press("Enter");
      await dialog.waitFor({ state: "detached" });
      assert.deepEqual(await page.evaluate(() => window.moved), ["x11"]);
    },
  );
