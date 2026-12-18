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
    await root.locator(".card").first().press("Control+Enter");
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
