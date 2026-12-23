import assert from "node:assert/strict";
import { scenario, settled } from "./scenario.mjs";
await scenario(
  "atomic rename and permissions",
  `root.render(<><FileBrowser bulkRename initialFiles={files} height={550}/><FileBrowser bulkRename files={files} selectedIds={["a","b"]} getPermissions={item=>({rename:item.id!=="a"})}/></>)`,
  async (page, root, button) => {
    await root.locator(".card").first().focus();
    await page.keyboard.press("Control+a");
    await button("Rename multiple items").click();
    const dialog = root.locator("dialog");
    await dialog.getByLabel("Prefix").fill("Raw-");
    await dialog.getByLabel("Start numbering at").fill("4");
    assert.match(await dialog.innerText(), /Raw-Alpha-\d.txt/);
    await dialog.locator(".primary").click();
    await settled(page);
    await root.getByText(/^Raw-Alpha/).waitFor();
    await root.focus();
    await page.keyboard.press("Control+z");
    await root.getByText("Alpha.txt").waitFor();
    const second = page.locator(".h2fb").last();
    await second.getByRole("button", { name: "Rename multiple items" }).click();
    await second.getByLabel("Prefix").fill("Test");
    assert(await second.locator("dialog .primary").isDisabled());
    assert.match(
      await second.locator("dialog").innerText(),
      /permission required/,
    );
  },
);
await scenario(
  "lazy children, retry, deduplication and cancellation",
  `window.calls=[];window.loaded=0;
function App(){
 const [n,setN]=useState(0);window.reset=()=>{set(files.slice(0,3));setN(n+1)};
 const [entries,set]=useState(files.slice(0,3));
 return <FileBrowser files={entries} datasetKey={n} lazyFolders={{canLoad:()=>true,load:(folder,signal)=>new Promise((resolve,reject)=>window.calls.push({signal,resolve,reject})),onLoaded:(folder,children)=>{window.loaded++;set(old=>[...old,...children])}}}/>
}root.render(<App/>);window.child=files[3];`,
  async (page, root, button) => {
    const count = root.locator("main .folder-card small");
    // An unloaded lazy folder has an unknown count, not an empty one.
    assert.equal((await count.textContent()).trim(), "");
    await button("Expand Photos").click();
    await root.locator("aside").getByText("Loading files…").waitFor();
    const card = root
      .locator("main")
      .getByRole("button", { name: "Photos", exact: true });
    await card.click();
    await root.locator("main .folder-feedback").waitFor();
    assert.equal(await page.evaluate(() => window.calls.length), 1);
    await page.evaluate(() => window.calls[0].reject());
    await root.locator("main").getByText("Try again").click();
    await page.evaluate(() => window.calls[1].resolve([window.child]));
    await root.getByText("Child.jpg").waitFor();
    await page.evaluate(() => window.reset());
    await button("Expand Photos").click();
    await page.waitForFunction(() => window.calls.length === 3);
    await page.evaluate(() => window.reset());
    await page.waitForFunction(() => window.calls[2].signal.aborted);
    await page.evaluate(() => window.calls[2].resolve([]));
    assert.equal(await page.evaluate(() => window.loaded), 1);
    await card.click();
    await page.waitForFunction(() => window.calls.length === 4);
    await page.evaluate(() => window.calls[3].resolve([]));
    await root
      .locator("main .folder-feedback")
      .filter({ hasText: "No files to display" })
      .waitFor();
    await button("Back").click();
    await count.filter({ hasText: "0 files" }).waitFor();
  },
);
await scenario(
  "Organize loads a lazy source folder with retry",
  `window.calls=[];
function App(){
 const [entries,set]=useState(files.slice(0,3));
 return <FileBrowser files={entries} lazyFolders={{canLoad:()=>true,load:()=>new Promise((resolve,reject)=>window.calls.push({resolve,reject})),onLoaded:(folder,children)=>set(old=>[...old,...children])}}/>
}root.render(<App/>);window.child=files[3];`,
  async (page, root, button) => {
    await button("Organize").click();
    await root.getByLabel("Source folder").selectOption("folder");
    const board = root.locator(".board > section").first();
    await board.getByText("Loading files…").waitFor();
    assert.equal(await board.locator(".empty").count(), 0);
    assert.equal(await board.locator(".board-top > small").textContent(), "");
    assert.equal(await page.evaluate(() => window.calls.length), 1);
    await page.evaluate(() => window.calls[0].reject());
    await board.getByText("Try again").click();
    await page.evaluate(() => window.calls[1].resolve([window.child]));
    await board.getByText("Child.jpg").waitFor();
    assert.equal(await board.locator(".board-top > small").textContent(), "1");
    assert.equal(await board.locator(".folder-feedback").count(), 0);
    assert.equal(await page.evaluate(() => window.calls.length), 2);
  },
);
await scenario(
  "controlled pages and infinite window",
  `window.requests=[];const rows=Array.from({length:350},(_,i)=>({...files[1],id:"i"+i,name:i+".txt"}));
function Host(){const [options,set]=useState({page:2,hasMore:true,nextCursor:"p3"});window.change=set;return <FileBrowser files={options.mode?rows:files} height={500} filters pagination={{...options,onRequest:r=>window.requests.push(r)}}/>}
root.render(<Host/>);`,
  async (page, root, button) => {
    await button("Next page").click();
    assert(await button("Next page").isDisabled());
    assert.deepEqual(
      await page.evaluate(() => window.requests.map((r) => [r.page, r.cursor])),
      [[3, "p3"]],
    );
    await page.evaluate(() =>
      window.change({ page: 3, loading: true, hasMore: false }),
    );
    await page.waitForFunction(
      () => document.querySelector(".page-controls").ariaBusy === "true",
    );
    await page.evaluate(() => window.change({ page: 3, hasMore: false }));
    await button("Previous page").click();
    await root.getByRole("combobox", { name: "Sort by" }).selectOption("name");
    await page.waitForFunction(() => window.requests.length === 3);
    assert.deepEqual(
      await page.evaluate(() => window.requests.at(-1).sort),
      "name",
    );
    await root.getByPlaceholder("Search files").fill("Alpha");
    await page.waitForFunction(() => window.requests.at(-1).query === "Alpha");
    await root.getByPlaceholder("Search files").fill("");
    await page.evaluate(() =>
      window.change({
        page: 1,
        mode: "infinite",
        hasMore: true,
        loading: true,
      }),
    );
    await root.locator(".windowed").waitFor();
    await page.evaluate(() => {
      window.requests = [];
      window.change({
        page: 1,
        mode: "infinite",
        hasMore: true,
        nextCursor: "b",
      });
    });
    await root.locator("main").evaluate((e) => (e.scrollTop = e.scrollHeight));
    await page.waitForFunction(() =>
      window.requests.some((r) => r.cursor === "b"),
    );
    assert((await root.locator(".card").count()) < 100);
    assert.equal(
      await page.evaluate(
        () => window.requests.filter((r) => r.cursor === "b").length,
      ),
      1,
    );
  },
);
await scenario(
  "host versions, restrictions and retry",
  `function App(){
 const [step,set]=useState(0);window.step=set;
 return <FileBrowser files={files} readOnly={step===2} getPermissions={()=>({download:false})} versionHistory={file=>({versions:step?[{id:"V1",date:1,size:100,author:"Jo",metadata:<em>Original</em>}]:[],error:step===1?"Offline":undefined,onRetry:()=>set(2),onPreview:v=>{window.preview=v.id},onRestore:async()=>"Locked",onDownload:()=>{}})}/>}
root.render(<App/>);`,
  async (page, root, button) => {
    await root.locator('[data-entry="a"] .card').click({ button: "right" });
    await button("Version history").click();
    const d = root.locator("dialog");
    await d.getByText("No versions yet").waitFor();
    await page.evaluate(() => window.step(1));
    await button("Try again").click();
    await d.waitFor({ state: "detached" });
    await root.locator('[data-entry="a"] .card').click({ button: "right" });
    await button("Version history").click();
    await d.getByText("Original").waitFor();
    assert.equal(await d.getByRole("button", { name: "Download" }).count(), 0);
    assert.equal(
      await d.getByRole("button", { name: "Restore version" }).count(),
      0,
    );
    await button("Preview").click();
    assert.equal(await page.evaluate(() => window.preview), "V1");
    await page.evaluate(() => window.step(3));
    await button("Restore version").click();
    await d.getByText("Locked").waitFor();
  },
);
await scenario(
  "controlled access intents and host validation",
  `window.changes=[];function Host(){
 const [locked,set]=useState(false);window.lock=()=>set(true);
 const roles=[{id:"viewer",label:"Viewer"},{id:"editor",label:"Editor"}];
 return <FileBrowser files={files} getPermissions={()=>({manageAccess:!locked})} sharing={()=>({roles,link:{access:"viewer",options:roles},members:[{id:"1",name:"Anna",role:"viewer"},{id:"2",name:"Kim",role:"editor",locked:true}],onChange:async c=>{window.changes.push(c);if(c.type==="invite")return "Team only"}})}/>
}root.render(<Host/>);`,
  async (page, root, button) => {
    await root.locator('[data-entry="a"] .card').click({ button: "right" });
    await button("Manage access").click();
    const d = root.locator("dialog");
    await d.getByLabel("Email address").fill("hello@example.com");
    await button("Invite").click();
    await d.getByText("Team only").waitFor();
    await d.getByLabel("Role for Anna").selectOption("editor");
    await d.getByLabel("Link access").selectOption("editor");
    await button("Remove Anna").click();
    assert.equal(await button("Remove Kim").count(), 0);
    assert.deepEqual(
      await page.evaluate(() => window.changes.map((x) => x.type)),
      ["invite", "role", "link", "remove"],
    );
    await page.evaluate(() => window.lock());
    await button("Invite").waitFor({ state: "detached" });
    assert(await d.getByLabel("Link access").isDisabled());
  },
);
await scenario(
  "panel transfers by pointer, keyboard, rejection and cancellation",
  `import {createDropChannel} from "h2-react-file-browser";const channel=createDropChannel();window.received=[];const deliver=t=>window.received.push(t);
root.render(<><FileBrowser files={files} selectedIds={["a"]} transfers={{channel,panelId:"source"}} height={390}/><FileBrowser files={[]} height={390} transfers={{channel,panelId:"target",targets:[{id:"no",label:"Locked",canDrop:()=>false,onDrop:deliver},{id:"yes",label:"Inbox",canDrop:t=>t.sourcePanel==="source",onDrop:deliver}]}}/></>);`,
  async (page, root, button) => {
    const send = button("Send to"),
      target = page.getByRole("button", { name: "Inbox", exact: true });
    await send.press("Enter");
    await target.waitFor();
    await page.waitForFunction(
      () => document.activeElement?.textContent === "Inbox",
    );
    await page.keyboard.press("Escape");
    await target.waitFor({ state: "detached" });
    assert(await send.evaluate((e) => document.activeElement === e));
    await send.press("Enter");
    await target.press("Enter");
    const expected = {
      ids: ["a"],
      sourcePanel: "source",
      targetPanel: "target",
      targetId: "yes",
    };
    assert.deepEqual(await page.evaluate(() => window.received), [expected]);
    const source = root.locator('[data-entry="a"] .card'),
      dataTransfer = await page.evaluateHandle(() => new DataTransfer());
    await source.dispatchEvent("dragstart", { dataTransfer });
    const denied = page.locator('[data-drop="rejected"]');
    await settled(page);
    await denied.dispatchEvent("dragover", { dataTransfer });
    await denied.dispatchEvent("drop", { dataTransfer });
    await source.dispatchEvent("dragend", { dataTransfer });
    await target.waitFor({ state: "detached" });
    assert.equal(await page.evaluate(() => window.received.length), 1);
    await source.dispatchEvent("dragstart", { dataTransfer });
    await target.dispatchEvent("dragover", { dataTransfer });
    await target.dispatchEvent("drop", { dataTransfer });
    await source.dispatchEvent("dragend", { dataTransfer });
    assert.deepEqual(await page.evaluate(() => window.received), [
      expected,
      expected,
    ]);
  },
);
