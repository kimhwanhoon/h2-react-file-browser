import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";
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
    assert.match(await dialog.innerText(), /Raw-Alpha\d.txt/);
    await dialog.locator(".primary").click();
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
    await button("Expand Photos").click();
    await root.locator("aside").getByText("Loading files…").waitFor();
    await button("Photos").click();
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
    await button("Photos").click();
    await page.waitForFunction(() => window.calls.length === 4);
    await page.evaluate(() => window.calls[3].resolve([]));
    await root
      .locator("main .folder-feedback")
      .filter({ hasText: "No files to display" })
      .waitFor();
  },
);
