import assert from "node:assert/strict";
import { browsers, fixture } from "./browser.mjs";
import { settled } from "./scenario.mjs";
const mount = await fixture(`
const entries=[{id:"1",name:"Notes.txt",date:1,parent:"root",star:true}];
function App(){
 const [active,setActive]=useState();
 const [mode,setMode]=useState("custom");
 const side={width:254,collapsible:true,collapsibleSections:true,activeId:active,onNavigate:()=>setActive(undefined),
   favorites:false,order:["recent","allFiles","favorites"],folders:false,
   top:<b>North</b>,bottom:<b>South</b>,storage:{used:75,total:mode==="zero"?0:100},
   sections:["navigation",{id:"local",label:"Teams",items:[{id:"alpha",label:"Alpha",badge:5,onClick:setActive},{id:"beta",label:"Beta",onClick:setActive}]},"tags"]};
 return <>
 <select id="mode" value={mode} onChange={e=>setMode(e.target.value)}>
 {["custom","hidden","replace","compact","zero","disabled","off","ko","narrow"].map(v=><option key={v}>{v}</option>)}
 </select>
 <button onClick={()=>setActive("beta")}>External</button>
 <div style={{width:mode==="narrow"?460:"100%"}}>
 <FileBrowser initialFiles={entries} height={480} allowFullscreen readOnly disabled={mode==="disabled"} features={{favorites:mode!=="off"}} locale={mode==="ko"?"ko":"en"}
 compact={mode==="compact"} header={mode!=="narrow"} sidebar={mode==="hidden"?false:mode==="replace"?<b>Replacement</b>:side}/></div>
 <FileBrowser initialFiles={entries} height={240} />
 </>;
}
root.render(<App/>);`);
for (const engine of ["chromium", "firefox", "webkit"]) {
  const browser = await browsers[engine].launch();
  try {
    const page = await browser.newPage({
      hasTouch: true,
      viewport: { width: 1366, height: 900 },
    });
    page.setDefaultTimeout(4000);
    await mount(page);
    const instance = page.locator(".h2fb").first();
    const aside = instance.locator("aside");
    const button = (name) =>
      instance.getByRole("button", { name, exact: true });
    const mode = (value) => page.locator("#mode").selectOption(value);
    assert.equal((await aside.boundingBox()).width, 254);
    assert.deepEqual(await aside.locator("nav button").allTextContents(), [
      "Recent",
      "All files",
    ]);
    assert.equal(await instance.locator(".card .star").count(), 1);
    assert.equal(
      await aside.locator("progress").getAttribute("aria-valuetext"),
      "75 B of 100 B used",
    );
    await button("Alpha").press("Enter");
    await page.keyboard.press(
      engine === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab",
    );
    assert.equal(
      await aside.locator("button:focus").getAttribute("title"),
      "Beta",
    );
    assert.equal(
      await aside.locator("[aria-current]").getAttribute("title"),
      "Alpha",
    );
    await page.getByText("External").click();
    assert.equal(
      await aside.locator("[aria-current]").getAttribute("title"),
      "Beta",
    );
    await button("Teams").click();
    assert.equal(await button("Teams").getAttribute("aria-expanded"), "false");
    assert.equal(await button("Alpha").count(), 0);
    await button("Teams").click();
    await button("Collapse sidebar").click();
    assert.equal((await aside.boundingBox()).width, 68);
    assert.equal(await button("Alpha").getAttribute("title"), "Alpha");
    assert.equal(await instance.locator(".sidebar-grip").count(), 0);
    await button("Expand sidebar").click();
    assert.equal((await aside.boundingBox()).width, 254);
    await mode("off");
    assert.equal(await instance.locator(".star").count(), 0);
    await mode("zero");
    assert.equal(await aside.locator("progress").count(), 0);
    await mode("ko");
    await button("사이드바 접기").waitFor();
    await mode("disabled");
    assert.equal(await instance.evaluate((el) => el.inert), true);
    await mode("hidden");
    assert.equal(
      await instance.locator("aside,.sidebar-grip,.folder-menu").count(),
      0,
    );
    assert.equal(
      await page.locator(".h2fb").last().locator("aside").count(),
      1,
    );
    await mode("replace");
    assert.equal(await aside.innerText(), "Replacement");
    await mode("narrow");
    await button("Open menu").tap();
    await aside.waitFor();
    await page.keyboard.press("Escape");
    await instance.locator(".folder-menu:focus").waitFor();
    await mode("compact");
    await button("Open menu").tap();
    await button("Alpha").tap();
    await settled(page);
    await aside.waitFor({ state: "hidden" });
    await button("Enter fullscreen").click();
    await aside.waitFor();
    await button("Exit fullscreen").click();
    await aside.waitFor({ state: "hidden" });
    console.log(
      engine,
      "sidebar visibility, order, custom links, storage, focus, isolation, compact and fullscreen passed",
    );
  } finally {
    await browser.close();
  }
}
