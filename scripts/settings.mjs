import { browsers, fixture } from "./browser.mjs";
import assert from "node:assert/strict";
const mount = await fixture(`
const entries=[{id:"file",parent:"root",name:"Notes.txt",date:1}];
function App(){
 const [flag,setFlag]=useState(false);
 const [mode,setMode]=useState("custom");
 const [theme,setTheme]=useState("light");
 const settings={items:["language","view","thumbnailSize","theme","reduceMotion",
 {id:"local",label:"Team",render:({readOnly})=><label><input type="checkbox" checked={flag} onChange={()=>setFlag(!flag)}/>{readOnly?"Review":"Write"}</label>}]};
 return <>
 <select id="mode" onChange={e=>setMode(e.target.value)}>{["custom","replace","hide","disabled","locked","default"].map(v=><option key={v}>{v}</option>)}</select>
 <output>{theme}</output>
 <FileBrowser compact readOnly initialFiles={entries} defaultAppearance={{theme:"light"}} onAppearanceChange={value=>setTheme(value.theme)}
 header={{appearance:mode!=="hide"}} locale={mode==="locked"?"en":undefined}
 settings={mode==="replace"?{render:({close,setView})=><button onClick={()=>{setView("list");close()}}>Apply</button>}:mode==="disabled"?false:mode==="default"?{}:settings}/>
 <FileBrowser height={300} initialFiles={entries} defaultAppearance={{theme:"light"}}/>
 </>;
}
root.render(<App/>);`);
for (const engine of ["chromium", "firefox", "webkit"]) {
  const browser = await browsers[engine].launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 720, height: 870 },
    });
    page.setDefaultTimeout(4500);
    await mount(page);
    const a = page.locator(".h2fb").first(),
      b = page.locator(".h2fb").last();
    const open = a.getByRole("button", { name: "Settings", exact: true });
    const modal = a.getByRole("dialog");
    const mode = (value) => page.locator("#mode").selectOption(value);
    await open.press("Enter");
    await modal
      .getByRole("combobox", { name: "Language", exact: true })
      .selectOption("ko");
    assert.equal(await modal.getAttribute("aria-label"), "설정");
    assert.equal(await b.getAttribute("lang"), "en");
    await modal.locator("select").first().selectOption("en");
    await modal.getByLabel("File view").selectOption("list");
    assert.equal(await modal.getByLabel("Thumbnail size").count(), 0);
    await modal.getByLabel("File view").selectOption("grid");
    await modal.getByLabel("Thumbnail size").press("ArrowRight");
    await modal.getByRole("button", { name: "Dark", exact: true }).click();
    assert.equal(await page.locator("output").innerText(), "dark");
    assert.equal(await b.getAttribute("data-theme"), "light");
    await modal.getByLabel("Reduce motion").check();
    await modal.getByLabel("Review").check();
    await page.keyboard.press("Escape");
    await a.locator("header button[aria-label=Settings]:focus").waitFor();
    assert.equal(await a.locator(".thumb-size").inputValue(), "208");
    await open.press("Enter");
    assert.equal(await modal.getByLabel("Review").isChecked(), true);
    await page.keyboard.press("Escape");
    await mode("replace");
    await open.press("Enter");
    await modal.getByText("Apply").click();
    await a.locator(".row-name").waitFor();
    for (const key of ["hide", "disabled"]) {
      await mode(key);
      assert.equal(await open.count(), 0);
    }
    await mode("locked");
    await open.press("Enter");
    assert.equal(await modal.getByLabel("Language").count(), 0);
    await page.keyboard.press("Escape");
    await mode("default");
    await open.press("Enter");
    await modal.getByLabel("File view").waitFor();
    await page.keyboard.press("Escape");
    await b
      .getByRole("button", { name: "Appearance", exact: true })
      .press("Enter");
    await b.getByRole("dialog", { name: "Appearance" }).waitFor();
    assert.equal(await b.locator("dialog select").count(), 0);
    console.log(
      engine,
      "settings defaults, locale, custom content, callbacks, focus and isolation passed",
    );
  } finally {
    await browser.close();
  }
}
