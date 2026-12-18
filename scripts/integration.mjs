import { browsers, fixture } from "./browser.mjs";
import assert from "node:assert/strict";
async function scenario(name, jsx, exercise) {
  const mount = await fixture(`
 const files=[
 {id:"folder",name:"Photos",folder:true,parent:"root",date:1},
 {id:"a",name:"Alpha.txt",body:"Alpha",parent:"root",date:3,size:5,mime:"text/plain",metadata:{owner:"Zoe"}},
 {id:"b",name:"Beta.png",parent:"root",date:2,size:8,mime:"image/png",metadata:{owner:"Amy"}},
 {id:"c",name:"Child.jpg",parent:"folder",date:4,mime:"image/jpeg"}];
 ${jsx}`);
  for (const engine of process.env.H2_TEST_ENGINE
    ? [process.env.H2_TEST_ENGINE]
    : ["chromium", "firefox", "webkit"]) {
    const browser = await browsers[engine].launch();
    try {
      const page = await browser.newPage({
        viewport: { width: 1280, height: 840 },
      });
      page.setDefaultTimeout(4000);
      const errors = [];
      page.on("pageerror", (err) => errors.push(err.message));
      await mount(page);
      const root = page.locator(".h2fb").first();
      await exercise(page, root, (name) =>
        root.getByRole("button", { name, exact: true }),
      );
      assert.deepEqual(errors, []);
      console.log(engine, name, "passed");
    } finally {
      await browser.close();
    }
  }
}
await scenario(
  "controlled state",
  `function App(){
 const [folder,change]=useState("root"),[q,search]=useState(""),[ids,select]=useState([]),[sort,order]=useState("newest");
 return <><output>{JSON.stringify([folder,q,ids,sort])}</output><FileBrowser files={files} currentFolderId={folder} onFolderChange={change}
 view="grid" onViewChange={v=>window.requested=v} sort={sort} onSortChange={order} selectedIds={ids} onSelectionChange={select}
 searchQuery={q} onSearchChange={search}/></>
}
root.render(<App/>);`,
  async (page, root, button) => {
    await button("List view").click();
    assert.equal(await page.evaluate(() => window.requested), "list");
    await root.locator(".card").first().waitFor();
    await root.locator(".sort select").selectOption("2");
    await root.locator("aside").getByText("Photos", { exact: true }).click();
    await root.locator('[data-entry="c"] .check').press("Enter");
    assert.deepEqual(JSON.parse(await page.locator("output").innerText()), [
      "folder",
      "",
      ["c"],
      "size",
    ]);
    await root
      .locator("input[type=search],.search input")
      .first()
      .fill("Alpha");
    await root.getByText("Alpha.txt", { exact: true }).first().waitFor();
    assert.deepEqual(JSON.parse(await page.locator("output").innerText()), [
      "folder",
      "Alpha",
      [],
      "size",
    ]);
  },
);
await scenario(
  "imperative handle",
  `import {createRef} from "react";
const ref=createRef();window.api=ref;
root.render(<><FileBrowser ref={ref} initialFiles={files}/><FileBrowser initialFiles={files}/></>);`,
  async (page, root, button) => {
    const run = (fn, arg) =>
      page.evaluate(([f, id]) => window.api.current[f](id), [fn, arg]);
    assert.equal(await run("navigateTo", "missing"), false);
    await run("selectAll");
    await root.locator(".selection").waitFor();
    assert.equal(
      await page.locator(".h2fb").last().locator(".picked").count(),
      0,
    );
    await run("clearSelection");
    await root.locator(".selection").waitFor({ state: "hidden" });
    await run("navigateTo", "folder");
    await root.getByText("Child.jpg").waitFor();
    assert.equal(await run("openPreview", "a"), false);
    await run("openPreview", "c");
    await root.locator(".viewer-bar").waitFor();
    await page.keyboard.press("Escape");
    await root.locator(".card").waitFor();
    await run("focusSearch");
    await root.locator(".search input:focus").waitFor();
  },
);
await scenario(
  "file validation",
  `window.errors=[];
root.render(<FileBrowser initialFiles={files} uploadOptions={{accept:[".txt","image/*"],maxFiles:1,maxFileSize:3,allowFolders:true}} onUploadRejected={errors=>window.errors.push(errors.map(x=>x.reason))}/>);`,
  async (page, root, button) => {
    await button("Upload folder").waitFor();
    const input = root.locator("input[type=file]").first();
    await input.setInputFiles(
      ["ok.txt", "large.txt", "bad.pdf", "next.png"].map((name, i) => ({
        name,
        mimeType: i === 3 ? "image/png" : "",
        buffer: Buffer.from(i === 1 ? "1234" : "x"),
      })),
    );
    await root.getByText("ok.txt", { exact: true }).waitFor();
    assert.deepEqual(await page.evaluate(() => window.errors), [
      ["size", "type", "count"],
    ]);
    await root.evaluate((node) => {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File(["x"], "bad.exe"));
      node.dispatchEvent(
        new DragEvent("drop", {
          dataTransfer,
          bubbles: true,
          cancelable: true,
        }),
      );
    });
    await page.waitForFunction(() => window.errors.length === 2);
    assert.deepEqual(await page.evaluate(() => window.errors[1]), ["type"]);
  },
);
await scenario(
  "picker",
  `function App(){
 const [kind,set]=useState("both");
 return <><button id="kind" onClick={()=>set("folder")}>Switch</button><FileBrowser initialFiles={files} mode="picker" multiple maxSelection={2} selectionMode={kind} accept={["image/*"]} onConfirm={rows=>window.result=rows.map(x=>x.id)} onCancel={()=>window.cancelled=true}/></>
}root.render(<App/>);`,
  async (page, root, button) => {
    assert.equal(await button("Select").isDisabled(), true);
    assert.equal(await root.locator("input[type=file]").count(), 0);
    await root.locator('[data-entry="a"] .card').click();
    assert.equal(await button("Select").isDisabled(), true);
    await root.locator('[data-entry="b"] .card').click();
    await root.locator('[data-entry="folder"] .check').press("Enter");
    await button("Select").click();
    assert.deepEqual(await page.evaluate(() => window.result), ["b", "folder"]);
    await page.locator("#kind").click();
    await button("Select").click();
    assert.deepEqual(await page.evaluate(() => window.result), ["folder"]);
    await root.locator(".folder-card button").first().click();
    await root.getByText("Child.jpg").waitFor();
    assert.equal(await button("Select").isDisabled(), true);
    await button("Cancel").press("Enter");
    assert.equal(await page.evaluate(() => window.cancelled), true);
  },
);
await scenario(
  "card slots",
  `root.render(<FileBrowser initialFiles={files} renderFileCard={({file,selected})=><span>{file.name} {selected?"picked":"idle"}</span>} renderFolderCard={({folder,count})=><span>{folder.name} ({count})</span>} renderFileBadge={file=><i>{file.id}</i>} renderFileFooter={file=><small>{file.mime}</small>}/>);`,
  async (page, root, button) => {
    await root.getByText("Photos (1)").waitFor();
    assert.equal(await root.locator(".file-badge").count(), 2);
    await root.locator('[data-entry="a"] .check').press("Enter");
    await root.getByText("Alpha.txt picked").waitFor();
    await button("Alpha.txt").press("Enter");
    await root.locator(".viewer-bar").waitFor();
    await page.keyboard.press("Escape");
    await root.locator(".card:focus").waitFor();
    await root.getByText("Photos (1)").click();
    await root.getByText("Child.jpg idle").waitFor();
  },
);
await scenario(
  "metadata columns",
  `root.render(<FileBrowser initialFiles={files} defaultView="list" columns={[
 {key:"name",pinned:true,width:240},{key:"owner",label:"Owner",width:140,render:x=>x.metadata.owner,compare:(a,b)=>a.metadata.owner.localeCompare(b.metadata.owner)},
 {key:"size"},{key:"date",hidden:true}]}/>);`,
  async (page, root, button) => {
    assert.deepEqual(await root.locator(".file-cell").allTextContents(), [
      "Zoe",
      "5 B",
      "Amy",
      "8 B",
    ]);
    await button("Owner").click();
    assert.equal(
      await root.locator(".row-name strong").first().innerText(),
      "Beta.png",
    );
    const resize = root.getByRole("separator", { name: "Resize Owner column" });
    await resize.press("ArrowRight");
    assert.equal(await resize.getAttribute("aria-valuenow"), "152");
    await button("Owner").press("Alt+ArrowRight");
    assert.equal(
      await root
        .locator(".file-heading button")
        .last()
        .getAttribute("aria-label"),
      "Owner",
    );
    await root.locator(".row-name").first().press("Enter");
    assert.equal(
      await root.locator(".viewer-bar strong").innerText(),
      "Beta.png",
    );
  },
);
await scenario(
  "entry permissions",
  `import {createRef} from "react";
const ref=createRef();window.api=ref;window.actions=[];
root.render(<FileBrowser ref={ref} initialFiles={files.map(f=>({...f,url:"data:text/plain,abc"}))} getPermissions={item=>item.id==="b"||item.id==="c"?{preview:false,rename:false,download:false,copy:false,move:false,delete:false}:{download:false}} onFileAction={a=>window.actions.push(a.type)}/>);`,
  async (page, root, button) => {
    const denied = root.locator('[data-entry="b"]');
    await denied.locator(".card").click();
    assert.equal(await root.locator(".viewer-bar").count(), 0);
    assert.equal(
      await page.evaluate(() => window.api.current.openPreview("b")),
      false,
    );
    await denied.locator(".card").press("Space");
    assert.equal(await root.locator("dialog").count(), 0);
    await button("Actions for Beta.png").click();
    assert.doesNotMatch(
      await root.locator("dialog").innerText(),
      /Rename|Download|Move|Copy|Preview|Quick|Trash/,
    );
    await page.keyboard.press("Escape");
    await root.locator('[data-entry="a"] .card').click();
    await root.locator(".viewer-bar").waitFor();
    await page.keyboard.press("ArrowRight");
    assert.equal(
      await root.locator(".viewer-bar strong").innerText(),
      "Alpha.txt",
    );
    assert.equal(await root.locator("a[download]").count(), 0);
    await page.keyboard.press("Escape");
    await root.locator('[data-entry="folder"] .check').press("Enter");
    await page.keyboard.press("Delete");
    await root.locator('[data-entry="folder"]').waitFor();
    await page.keyboard.press("Control+a");
    await page.keyboard.press("Delete");
    assert.deepEqual(await page.evaluate(() => window.actions), []);
    assert.equal(await root.locator(".card").count(), 2);
  },
);
