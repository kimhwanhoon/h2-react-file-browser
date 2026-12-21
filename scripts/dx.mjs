import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";
const only = process.argv[2];

if (!only || only === "headless")
  await scenario(
    "headless state uses the same navigation, selection and controlled edit rules",
    `import {useHeadlessFileBrowser} from "h2-react-file-browser/headless";
window.actions=[]; window.opened=[];
function Host() {
 const [items,set]=useState(files);
 const f=useHeadlessFileBrowser({files:items,selectionScope:"dataset",onFilesChange:set,
   onFileAction:a=>window.actions.push(a.type),onFileOpen:i=>window.opened.push(i.id)});
 return <div className="h2fb" dir={f.state.direction}><h1>{f.state.title}</h1>
   <output>{f.state.selectedIds.join(",")}</output>
   <input aria-label="Custom search" value={f.state.searchQuery} onChange={e=>f.actions.search(e.target.value)}/>
   <button onClick={()=>f.actions.goBack()}>Back</button>
   <button onClick={()=>f.actions.createFolder("Host folder")}>Create</button>
   {f.state.entries.map(i=><div key={i.id}><button onClick={()=>f.actions.open(i.id)}>{i.name}</button><button onClick={()=>f.actions.toggleSelection(i.id)}>Select {i.name}</button></div>)}
   {f.state.previewed && <section aria-label="Custom preview"><button onClick={()=>f.actions.closePreview()}>Close preview</button>{f.state.previewed.name}</section>}
 </div>;
}root.render(<Host/>);`,
    async (page, root, button) => {
      await button("Select Alpha.txt").click();
      await button("Photos").click();
      await root.getByRole("heading", { name: "Photos" }).waitFor();
      assert.equal(await root.locator("output").textContent(), "a");
      await button("Child.jpg").click();
      await root
        .getByRole("region", { name: "Custom preview" })
        .getByText("Child.jpg")
        .waitFor();
      assert.deepEqual(await page.evaluate(() => window.opened), ["c"]);
      await button("Close preview").click();
      await button("Back").click();
      await button("Create").click();
      await button("Host folder").waitFor();
      assert.deepEqual(await page.evaluate(() => window.actions), ["create"]);
      await root.getByRole("textbox", { name: "Custom search" }).fill("Beta");
      assert.equal(await button("Alpha.txt").count(), 0);
      await button("Beta.png").waitFor();
      await button("Beta.png").focus();
      await page.keyboard.press("Control+a");
      assert.equal(await root.locator("output").textContent(), "a");
    },
  );
