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

if (!only || only === "slots")
  await scenario(
    "custom slots compose default content and dispatch public actions within their panel",
    `const Header=({defaultContent})=><div data-header="custom">{defaultContent}<strong>Studio panel</strong></div>;
const Sidebar=({actions})=><aside aria-label="Studio folders"><button type="button" onClick={()=>actions.navigateTo("folder")}>Studio Photos</button></aside>;
const Toolbar=({state,actions})=><button type="button" disabled={!state.canEdit} onClick={()=>actions.createFolder("Studio folder")}>Studio create</button>;
const Status=({statusKind,defaultContent})=><>{statusKind==="error"?"Studio failed":defaultContent}</>;
function Host(){const [status,set]=useState("ready");window.setStatus=set;return <><FileBrowser initialFiles={files} height={450}
 slots={{header:Header,toolbar:Toolbar,sidebar:Sidebar,status:Status}} status={status}/><FileBrowser initialFiles={files} height={330}/></>;}
root.render(<Host/>);`,
    async (page, root, button) => {
      await root.getByText("Studio panel").waitFor();
      await root.getByRole("textbox", { name: "Search files" }).waitFor();
      await button("Studio Photos").click();
      await root.getByRole("heading", { name: "Photos", level: 1 }).waitFor();
      await button("Studio create").click();
      await root
        .locator("main")
        .getByText("Studio folder", { exact: true })
        .waitFor();
      await page.evaluate(() => window.setStatus("error"));
      await root.getByRole("alert").getByText("Studio failed").waitFor();
      assert.equal(
        await page
          .locator(".h2fb")
          .last()
          .getByRole("heading", { name: "All files" })
          .count(),
        1,
      );
    },
  );

if (!only || only === "icons")
  await scenario(
    "custom SVG icons keep accessible labels, direction and panel scope",
    `const Custom=props=><svg {...props} data-design="studio" viewBox="0 0 24 24"><path d="M3 12h16"/></svg>;
root.render(<><FileBrowser initialFiles={files} height={450} direction="rtl" icons={{chevronLeft:Custom,search:Custom}}/>
<FileBrowser initialFiles={files} height={330}/></>);`,
    async (page, root, button) => {
      const arrow = button("Back").locator('[data-design="studio"]');
      await arrow.waitFor();
      assert.equal(await arrow.getAttribute("aria-hidden"), "true");
      assert.equal(await arrow.getAttribute("focusable"), "false");
      assert.match(await arrow.getAttribute("class"), /lucide-chevron-left/);
      assert.notEqual(
        await arrow.evaluate((e) => getComputedStyle(e).scale),
        "none",
      );
      await root.getByRole("textbox", { name: "Search files" }).waitFor();
      assert.equal(
        await root.locator('.search [data-design="studio"]').count(),
        1,
      );
      assert.equal(
        await page
          .locator(".h2fb")
          .last()
          .locator('[data-design="studio"]')
          .count(),
        0,
      );
    },
  );

if (!only || only === "tokens")
  await scenario(
    "CSS tokens customize spacing, borders, typography and shadows per panel",
    `const css=".configured{--h2fb-pane-padding:13px;--h2fb-grid-gap:7px;--h2fb-border-width:3px;--h2fb-card-radius:5px;--h2fb-card-shadow:none;--h2fb-dialog-shadow:none;--h2fb-font-size:17px;--h2fb-letter-spacing:1px}";
root.render(<><style>{css}</style><FileBrowser initialFiles={files} height={450} className="configured"/><FileBrowser initialFiles={files} height={330}/></>);`,
    async (page, root, button) => {
      const css = (el, property) =>
        el.evaluate(
          (node, p) => getComputedStyle(node).getPropertyValue(p),
          property,
        );
      assert.equal(await css(root, "font-size"), "17px");
      assert.equal(await css(root, "letter-spacing"), "1px");
      assert.equal(
        await css(root.locator("main"), "padding-inline-start"),
        "13px",
      );
      assert.equal(await css(root.locator(".folders"), "column-gap"), "7px");
      const card = root.locator(".folder-card");
      assert.equal(await css(card, "border-top-width"), "3px");
      assert.equal(await css(card, "border-top-left-radius"), "5px");
      assert.equal(await css(card, "box-shadow"), "none");
      await button("New folder").click();
      assert.equal(await css(root.getByRole("dialog"), "box-shadow"), "none");
      assert.equal(
        await css(page.locator(".h2fb").last(), "font-size"),
        "14px",
      );
    },
  );

if (!only || only === "plugins")
  await scenario(
    "experimental plugins register in order without leaking to adjacent panels",
    `window.calls=[];
const make=(id,label)=>({id,toolbar:()=>[{id:"stage",label,onSelect:()=>window.calls.push(label)}],
itemMenu:()=>[{id:"send",label:label+" menu",onSelect:c=>window.calls.push(c.ids.join(",")+":"+label)}]});
const alpha=make("alpha","Alpha plugin"), beta=make("beta","Beta plugin"), duplicate=make("alpha","Duplicate plugin");
const toolbar={actions:()=>[{id:"regular",label:"Host action",onSelect:()=>{}}]};
root.render(<><FileBrowser initialFiles={files} height={500} toolbar={toolbar} experimentalPlugins={[alpha,beta,duplicate]}
 itemMenu={{groups:[{items:["plugin:beta:send","plugin:alpha:send","rename"]}]}}/>
 <FileBrowser initialFiles={files} height={420} experimentalPlugins={[beta]}/>
 <FileBrowser initialFiles={files} height={300} experimentalPlugins={[alpha]} readOnly/></>);`,
    async (page, root, button) => {
      assert.deepEqual(
        await root.locator(".buttons .custom-action").allTextContents(),
        ["Host action", "Alpha plugin", "Beta plugin"],
      );
      assert.equal(await button("Duplicate plugin").count(), 0);
      assert.equal(
        await page
          .locator(".h2fb")
          .nth(1)
          .getByRole("button", { name: "Alpha plugin", exact: true })
          .count(),
        0,
      );
      assert.equal(
        await page
          .locator(".h2fb")
          .nth(2)
          .getByRole("button", { name: "Alpha plugin", exact: true })
          .count(),
        0,
      );
      await root.locator('[data-entry="a"] .card').click({ button: "right" });
      assert.deepEqual(
        await root.locator("dialog .custom-action").allTextContents(),
        ["Beta plugin menu", "Alpha plugin menu"],
      );
      await button("Beta plugin menu").click();
      assert.deepEqual(await page.evaluate(() => window.calls), [
        "a:Beta plugin",
      ]);
      await page
        .locator(".h2fb")
        .nth(1)
        .getByRole("button", { name: "Beta plugin", exact: true })
        .click();
      assert.deepEqual(await page.evaluate(() => window.calls), [
        "a:Beta plugin",
        "Beta plugin",
      ]);
    },
  );

if (!only || only === "api2")
  await scenario(
    "v2 plugin API and the v1 alias preserve defaults and precedence",
    `const legacy={id:"legacy",toolbar:()=>[{id:"show",label:"Legacy plugin",onSelect(){}}]};
 const stable={id:"stable",toolbar:()=>[{id:"show",label:"Stable plugin",onSelect(){}}]};
 root.render(<><FileBrowser initialFiles={files} height={400} experimentalPlugins={[legacy]}/>
 <FileBrowser initialFiles={files} height={400} plugins={[stable]} experimentalPlugins={[legacy]}/>
 <FileBrowser initialFiles={files} height={400} plugins={[]} experimentalPlugins={[legacy]}/></>);`,
    async (page, root, button) => {
      await button("Legacy plugin").waitFor();
      assert.equal(await root.getAttribute("lang"), "en");
      assert.equal(await root.getAttribute("dir"), "ltr");
      await root.locator(".grid").waitFor();
      const panels = page.locator(".h2fb");
      await panels
        .nth(1)
        .getByRole("button", { name: "Stable plugin", exact: true })
        .waitFor();
      assert.equal(
        await panels
          .nth(1)
          .getByRole("button", { name: "Legacy plugin", exact: true })
          .count(),
        0,
      );
      assert.equal(
        await panels
          .nth(2)
          .getByRole("button", { name: "Legacy plugin", exact: true })
          .count(),
        0,
      );
    },
  );

if (!only || only === "readOnlyActions")
  await scenario(
    "read-only browsers keep opted-in host actions without unlocking edits",
    `window.calls = [];
function Host() {
 const [panel,setPanel]=useState("readonly");
 window.setPanel=setPanel;
 const menuAction={id:"kb",label:"Create from folder",allowInReadOnly:true,onSelect:({ids})=>window.calls.push(ids)};
 return <FileBrowser files={files} readOnly={panel==="readonly"} disabled={panel==="disabled"} status={panel==="error"?"error":"ready"} mode={panel==="picker"?"picker":"browser"}
  height={480}
  toolbar={{actions:()=>[{id:"audit",label:"Open audit",allowInReadOnly:true,onSelect:()=>window.calls.push("audit")},{id:"edit",label:"Host edit",onSelect(){}}]}}
  plugins={[{id:"studio",itemMenu:({entries})=>entries[0]?.folder?[menuAction,{id:"edit",label:"Edit folder",onSelect(){}}]:[]}]}
  itemMenu={{groups:[{items:["open","plugin:studio:kb","plugin:studio:edit","rename","trash"]}]}}/>;
}
root.render(<Host/>);`,
    async (page, root, button) => {
      await button("Open audit").click();
      assert.equal(await button("Host edit").count(), 0);
      assert.equal(await button("Upload").count(), 0);
      assert.notEqual(
        await root.locator('[data-entry="folder"]').getAttribute("draggable"),
        "true",
      );
      await root
        .locator('[data-entry="folder"].folder-card')
        .click({ button: "right" });
      await button("Create from folder").click();
      assert.deepEqual(await page.evaluate(() => window.calls), [
        "audit",
        ["folder"],
      ]);
      await root
        .locator('[data-entry="folder"].folder-card')
        .click({ button: "right" });
      await button("Create from folder").waitFor();
      assert.equal(await button("Edit folder").count(), 0);
      assert.equal(await button("Rename").count(), 0);
      assert.equal(await button("Move to trash").count(), 0);
      await page.keyboard.press("Escape");
      for (const state of ["disabled", "error", "picker"]) {
        await page.evaluate((value) => window.setPanel(value), state);
        await button("Open audit").waitFor({ state: "hidden" });
      }
    },
  );

if (!only || only === "permanentDelete")
  await scenario(
    "confirmed permanent deletion respects permissions and reports the controlled proposal",
    `import {flushSync} from "react-dom";
window.calls = [];
function Host() {
 const [items,setItems] = useState(files);
 const [protect,setProtect] = useState(true);
 const [readOnly,setReadOnly] = useState(false);
 const [mode,setMode] = useState("permanent");
 window.setProtect=value=>flushSync(()=>setProtect(value));
 window.setReadOnly=value=>flushSync(()=>setReadOnly(value));
 window.setDeleteMode=value=>flushSync(()=>setMode(value));
 window.commitDelete=()=>flushSync(()=>setItems(window.proposed));
 return <FileBrowser files={items} deleteMode={mode} readOnly={readOnly} height={480}
  getPermissions={item=>({delete:!protect || item.id!=="c"})}
  onFilesChange={next=>window.proposed=next}
  onFileAction={({type,ids,requestedIds,nextFiles})=>window.calls.push({type,ids,requestedIds,next:nextFiles.map(i=>i.id)})}/>;
}
root.render(<Host/>);`,
    async (page, root, button) => {
      const folder = root.locator('[data-entry="folder"].folder-card');
      const menu = () => folder.click({ button: "right" });
      const action = button("Delete permanently");
      const confirm = page.getByRole("dialog", { name: "Delete permanently" });
      assert.equal(
        await root.getByRole("button", { name: "Trash", exact: true }).count(),
        0,
      );
      await menu();
      await button("Open folder").waitFor();
      assert.equal(await action.count(), 0);
      await page.keyboard.press("Escape");

      await page.evaluate(() => window.setProtect(false));
      await menu();
      await action.click();
      await confirm
        .getByRole("button", { name: "Cancel", exact: true })
        .click();
      assert.deepEqual(await page.evaluate(() => window.calls), []);
      const selection = root.getByRole("checkbox", {
        name: "Select Photos",
        exact: true,
      });
      await selection.click();
      await page.keyboard.press("Delete");
      await confirm.waitFor();
      await page.evaluate(() => window.setProtect(true));
      assert.equal(
        await confirm
          .getByRole("button", { name: "Delete permanently", exact: true })
          .isEnabled(),
        false,
      );
      await confirm
        .getByRole("button", { name: "Cancel", exact: true })
        .click();
      assert.deepEqual(await page.evaluate(() => window.calls), []);

      await page.evaluate(() => window.setProtect(false));
      await page.keyboard.press("Delete");
      await confirm.waitFor();
      assert.equal(
        await confirm
          .getByRole("button", { name: "Cancel", exact: true })
          .evaluate((button) => document.activeElement === button),
        true,
      );
      await confirm
        .getByRole("button", { name: "Delete permanently", exact: true })
        .click();
      await folder.waitFor();
      assert.deepEqual(await page.evaluate(() => window.calls), [
        {
          type: "delete",
          ids: ["folder", "c"],
          requestedIds: ["folder"],
          next: ["a", "b"],
        },
      ]);
      await page.evaluate(() => window.commitDelete());
      await folder.waitFor({ state: "detached" });
      await page.evaluate(() => window.setReadOnly(true));
      await root.locator('[data-entry="a"] .card').click({ button: "right" });
      await button("Preview").waitFor();
      assert.equal(await action.count(), 0);
      await page.keyboard.press("Escape");
      await page.evaluate(() => {
        window.setReadOnly(false);
        window.setDeleteMode("disabled");
      });
      await root.locator('[data-entry="a"] .card').click({ button: "right" });
      assert.equal(await action.count(), 0);
      assert.equal(await button("Move to trash").count(), 0);
    },
  );

if (!only || only === "permanentDelete")
  await scenario(
    "local permanent deletion cannot resurrect entries through edit history",
    `root.render(<FileBrowser initialFiles={files} deleteMode="permanent" height={480}/>);`,
    async (page, root, button) => {
      await button("New folder").click();
      const create = page.getByRole("dialog", { name: "New folder" });
      await create.getByRole("textbox").fill("Test folder");
      await create.getByRole("button", { name: "Create", exact: true }).click();
      await root
        .locator(".folder-card")
        .getByText("Test folder", { exact: true })
        .waitFor();
      await root.locator('[data-entry="a"] .card').click({ button: "right" });
      await button("Delete permanently").click();
      await page
        .getByRole("dialog", { name: "Delete permanently" })
        .getByRole("button", { name: "Delete permanently" })
        .click();
      await root.locator('[data-entry="a"]').waitFor({ state: "detached" });
      assert.equal(await button("Undo last change").isEnabled(), false);
      await root.focus();
      await page.keyboard.press("Control+z");
      assert.equal(await root.locator('[data-entry="a"]').count(), 0);
      await root
        .locator(".folder-card")
        .getByText("Test folder", { exact: true })
        .waitFor();
    },
  );

if (!only || only === "hostAppearance")
  await scenario(
    "host appearance follows theme changes without remounting or accepting uncommitted settings",
    `import {flushSync} from "react-dom";
function Host() {
 const [appearance,setAppearance]=useState({theme:"light",reduceMotion:false});
 const [editable,setEditable]=useState(true);
 window.useDark=()=>flushSync(()=>setAppearance({theme:"dark",reduceMotion:false}));
 window.acceptAppearance=()=>flushSync(()=>setAppearance(window.requestedAppearance));
 window.lockAppearance=()=>flushSync(()=>setEditable(false));
 return <FileBrowser files={files} height={480} settings={{items:["theme","reduceMotion"]}} appearance={appearance}
   onAppearanceChange={editable?value=>{window.requestedAppearance=value}:undefined}/>;
}
root.render(<Host/>);`,
    async (page, root, button) => {
      const selected = root.getByRole("checkbox", { name: "Select Alpha.txt" });
      await selected.click();
      assert.equal(await root.getAttribute("data-theme"), "light");
      await page.evaluate(() => window.useDark());
      assert.equal(await root.getAttribute("data-theme"), "dark");
      assert.equal(await selected.getAttribute("aria-checked"), "true");
      await button("Settings").click();
      await button("Light").click();
      assert.equal(await root.getAttribute("data-theme"), "dark");
      assert.deepEqual(await page.evaluate(() => window.requestedAppearance), {
        theme: "light",
        reduceMotion: false,
      });
      await page.evaluate(() => window.acceptAppearance());
      assert.equal(await root.getAttribute("data-theme"), "light");
      await page.evaluate(() => window.lockAppearance());
      assert.equal(await button("Dark").isEnabled(), false);
      assert.equal(
        await root.getByRole("checkbox", { name: "Reduce motion" }).isEnabled(),
        false,
      );
    },
  );

if (!only || only === "pendingDelete")
  await scenario(
    "concurrent permanent deletes dim only their targets and unlock on success or failure",
    `import {flushSync} from "react-dom";
const requests = new Map();
window.calls = [];
function Host() {
 const [items,setItems] = useState(files);
 const [view,setView] = useState("grid");
 window.setView = value => flushSync(() => setView(value));
 window.settleDelete = (id,success) => requests.get(id)[success ? "resolve" : "reject"]();
 return <FileBrowser files={items} view={view} deleteMode="permanent" height={520}
  onFileAction={async (action)=>{
    if (action.type !== "delete") return;
    const id = action.requestedIds[0];
    window.calls.push(id);
    await new Promise((resolve,reject)=>requests.set(id,{resolve,reject}));
    setItems(current=>current.filter(item=>!action.ids.includes(item.id)));
  }}
 />;
}
root.render(<Host/>);`,
    async (page, root, button) => {
      async function openConfirmation(name) {
        await button("Actions for " + name).click();
        await root
          .getByRole("dialog", { name, exact: true })
          .getByRole("button", { name: "Delete permanently", exact: true })
          .click();
        return root
          .getByRole("dialog", { name: "Delete permanently" })
          .getByRole("button", { name: "Delete permanently", exact: true });
      }
      const folder = root.locator('[data-entry="folder"].folder-card');
      const beta = root.locator('[data-entry="b"]');
      const selectedFolder = folder.getByRole("checkbox");
      await selectedFolder.click();
      const confirmation = await openConfirmation("Photos");
      await confirmation.evaluate((control) => {
        control.click();
        control.click();
      });
      await root
        .locator('[data-entry="folder"][data-delete-pending]')
        .waitFor();
      assert.equal(await selectedFolder.isEnabled(), false);
      assert.equal(await selectedFolder.getAttribute("aria-checked"), "false");
      assert.equal(await button("Actions for Photos").isEnabled(), false);
      assert.equal(await beta.getByRole("checkbox").isEnabled(), true);
      await page.waitForFunction(() => {
        const row = document.querySelector(
          '[data-entry="folder"][data-delete-pending]',
        );
        return row && Number(getComputedStyle(row).opacity) < 0.8;
      });
      assert.equal(
        await beta.evaluate((row) => getComputedStyle(row).opacity),
        "1",
      );
      for (const view of ["list", "columns", "grid"]) {
        await page.evaluate((layout) => window.setView(layout), view);
        const pending = root
          .locator('[data-entry="folder"][data-delete-pending]')
          .first();
        assert.equal(await pending.getByRole("checkbox").isEnabled(), false);
        assert.equal(await beta.getByRole("checkbox").isEnabled(), true);
      }
      await root.focus();
      await page.keyboard.press("Control+a");
      assert.equal(await selectedFolder.getAttribute("aria-checked"), "false");
      assert.equal(
        await beta.getByRole("checkbox").getAttribute("aria-checked"),
        "true",
      );
      await button("Clear selection").click();
      await root.focus();
      await page.keyboard.press("Delete");
      assert.deepEqual(await page.evaluate(() => window.calls), ["folder"]);

      await (await openConfirmation("Beta.png")).click();
      await root.locator('[data-entry="b"][data-delete-pending]').waitFor();
      const alpha = root.locator('[data-entry="a"] .card');
      await alpha.press("Space");
      const quick = root.locator("dialog.quick-dialog");
      await quick.waitFor();
      await page.keyboard.press("ArrowRight");
      assert.equal(await quick.getAttribute("aria-label"), "Alpha.txt");
      await page.keyboard.press("Escape");
      await alpha.click();
      const viewer = root.locator(".viewer-bar");
      await viewer.waitFor();
      await page.keyboard.press("ArrowRight");
      assert.match(await viewer.innerText(), /Alpha.txt/);
      assert.match(await viewer.innerText(), /1 \/ 1/);
      await page.keyboard.press("Escape");
      assert.deepEqual(await page.evaluate(() => window.calls), [
        "folder",
        "b",
      ]);
      await page.evaluate(() => window.settleDelete("folder", false));
      await root
        .getByText("Delete failed. The items are available again.")
        .waitFor();
      assert.equal(await selectedFolder.isEnabled(), true);
      assert.equal(await folder.getAttribute("data-delete-pending"), null);
      assert.equal(await beta.getByRole("checkbox").isEnabled(), false);
      await page.evaluate(() => window.settleDelete("b", true));
      await beta.waitFor({ state: "detached" });
      await root
        .locator("[data-delete-pending]")
        .first()
        .waitFor({ state: "detached" });
      await (await openConfirmation("Photos")).click();
      await root
        .locator('[data-entry="folder"][data-delete-pending]')
        .waitFor();
      await page.evaluate(() => window.settleDelete("folder", true));
      await folder.waitFor({ state: "detached" });
      assert.deepEqual(await page.evaluate(() => window.calls), [
        "folder",
        "b",
        "folder",
      ]);
    },
  );

if (!only || only === "hydration")
  await scenario(
    "system theme hydrates server markup without a mismatch",
    `import {renderToString} from "react-dom/server";
import {hydrateRoot} from "react-dom/client";
root.render(<div className="h2fb"/>);
const app=<FileBrowser initialFiles={files} height={400}/>;
const host=document.createElement("div");host.id="ssr";document.body.append(host);
window.serve=()=>{host.innerHTML=renderToString(app);};
window.hydrate=()=>hydrateRoot(host,app,{onRecoverableError:e=>window.recoverable=String(e)});`,
    async (page) => {
      // A server cannot read the visitor's color scheme.
      await page.evaluate(() => window.serve());
      await page.emulateMedia({ colorScheme: "dark" });
      await page.evaluate(() => window.hydrate());
      await page.waitForFunction(
        () => document.querySelector("#ssr > .h2fb")?.dataset.theme === "dark",
      );
      assert.equal(await page.evaluate(() => window.recoverable), undefined);
    },
  );

if (!only || only === "thumbnail")
  await scenario(
    "cards load a host thumbnail while preview keeps the original",
    `const svg=id=>"data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" id="'+id+'" width="4" height="4"/>');
root.render(<FileBrowser initialFiles={[...files,
 {id:"big",name:"Big.jpg",parent:"root",date:5,size:9e9,mime:"image/jpeg",url:svg("big"),thumbnailUrl:svg("big-thumb")},
 {id:"lake",name:"Lake.jpg",parent:"root",date:6,size:9,mime:"image/jpeg",url:svg("lake"),thumbnailUrl:svg("lake-thumb")}]}
 fileIcon={file=>file.id==="a"?<span>Host icon</span>:null}/>);`,
    async (page, root) => {
      const sources = () =>
        page.evaluate(() =>
          [...document.querySelectorAll("img")]
            .map((i) => decodeURIComponent(i.src).match(/id="([^"]+)"/)?.[1])
            .sort(),
        );
      await root.locator("main img").nth(1).waitFor();
      assert.deepEqual(await sources(), ["big-thumb", "lake-thumb"]);
      assert.equal(
        await root
          .locator(".custom-icon")
          .evaluate((e) => getComputedStyle(e).position),
        "relative",
      );
      await root.locator("main").getByText("Lake.jpg").click();
      await page.waitForFunction(() =>
        [...document.querySelectorAll("img")].some((i) =>
          decodeURIComponent(i.src).includes('id="lake"'),
        ),
      );
      assert(!(await sources()).includes("big"));
    },
  );

if (!only || only === "pickerActions")
  await scenario(
    "pickers offer only opted-in upload and folder creation",
    `window.picked=[];window.actions=[];
root.render(<><FileBrowser initialFiles={files} mode="picker" pickerActions={{upload:true,createFolder:true}}
 uploadOptions={{accept:["image/*"]}} onFileAction={a=>window.actions.push(a.type)}
 onConfirm={rows=>window.picked=rows.map(f=>f.name)} height={460}/>
<FileBrowser initialFiles={files} mode="picker" uploadOptions={{accept:["image/*"]}} height={300}/></>);`,
    async (page, root, button) => {
      const plain = page.locator(".h2fb").nth(1);
      await plain.locator(".card").first().waitFor();
      for (const name of ["Upload", "New folder", "Add root folder"])
        assert.equal(
          await plain.getByRole("button", { name, exact: true }).count(),
          0,
        );
      assert.equal(await plain.locator("input[type=file]").count(), 0);

      await button("New folder").click();
      const create = page.getByRole("dialog", { name: "New folder" });
      await create.getByRole("textbox").fill("Uploads");
      await create.getByRole("button", { name: "Create", exact: true }).click();
      await root.locator(".folder-card").getByText("Uploads").waitFor();
      await root.locator("input[type=file]").setInputFiles({
        name: "new.png",
        mimeType: "image/png",
        buffer: Buffer.from("x"),
      });
      const added = root.locator("main").getByText("new.png", { exact: true });
      await added.click();
      // Other edits stay unavailable in a picker.
      await page.keyboard.press("Delete");
      await added.waitFor();
      assert.equal(await button("Undo last change").isEnabled(), false);
      await button("Select").click();
      assert.deepEqual(await page.evaluate(() => window.picked), ["new.png"]);
      assert.deepEqual(await page.evaluate(() => window.actions), [
        "create",
        "import",
      ]);
    },
  );

if (!only || only === "hostReset")
  await scenario(
    "modal dialogs stay centered under a host margin reset",
    `root.render(<><style>{"@layer base{*,::before,::after,::backdrop{margin:0}}"}</style>
<FileBrowser initialFiles={files} height={480}/></>);`,
    async (page, root, button) => {
      await button("New folder").click();
      const dialog = page.getByRole("dialog", { name: "New folder" });
      const box = await dialog.boundingBox();
      const view = page.viewportSize();
      // Tailwind preflight and similar resets remove the browser's margin: auto.
      assert(
        Math.abs(box.x + box.width / 2 - view.width / 2) < 2,
        JSON.stringify(box),
      );
      assert(
        Math.abs(box.y + box.height / 2 - view.height / 2) < 2,
        JSON.stringify(box),
      );
      await page.keyboard.press("Escape");
      const card = root.locator('[data-entry="a"] .card');
      const at = await card.boundingBox();
      // Clear of the selection checkbox's hit area in the corner.
      await card.click({ button: "right", position: { x: 40, y: 10 } });
      const menu = await page
        .locator("dialog[data-pointer][open]")
        .boundingBox();
      // The menu opens at the pointer; it may flip above when the panel is short.
      assert(Math.abs(menu.x - (at.x + 40)) < 2, JSON.stringify([menu, at]));
    },
  );
