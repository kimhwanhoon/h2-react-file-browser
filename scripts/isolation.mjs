import { browsers, fixture } from "./browser.mjs";
import { settled } from "./scenario.mjs";
import assert from "node:assert/strict";

const mount = await fixture(`
 const seed=name=>[{id:"shared",name,parent:"root",body:"sample",date:1,size:6}];
 window.events=[];
 function App(){
  const [version,change]=useState(0),[mode,toggle]=useState("read");
  Object.assign(window,{change,toggle});
  const record=()=>window.events.push("right");
  return <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",height:800}}>
    <FileBrowser globalShortcuts datasetKey={version} initialFiles={seed(version?"new.txt":"left.txt")} onFilesChange={()=>window.events.push("left")} />
    <FileBrowser globalShortcuts readOnly={mode==="read"} disabled={mode==="off"} initialFiles={seed("right.txt")}
      fileProgress={[{id:"shared",status:"failed"}]} onRetryFiles={record} onFileAction={record} onFilesChange={record} />
  </div>
 }
 root.render(<App/>);
`);
const browser = await browsers.chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 2600, height: 840 },
  });
  page.setDefaultTimeout(4500);
  await mount(page);
  const left = page.locator(".h2fb").first(),
    right = page.locator(".h2fb").last();
  const button = (host, name) =>
    host.getByRole("button", { name, exact: true });
  const card = (host) => host.locator(".card");
  const key = (s) => page.keyboard.press(s);
  const toggle = (mode) => page.evaluate((m) => window.toggle(m), mode);
  const drop = (host) =>
    host.evaluate((el) => {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File(["test"], "upload.txt"));
      for (const type of ["dragover", "drop"])
        el.dispatchEvent(
          new DragEvent(type, {
            bubbles: true,
            cancelable: true,
            dataTransfer,
          }),
        );
    });
  await button(left, "New folder").click();
  await left.locator("[name=filename]").fill("Local");
  await key("Enter");
  await left.locator(".folders").getByText("Local").waitFor();
  assert(await button(left, "Undo last change").isEnabled());
  assert(await button(right, "Undo last change").isDisabled());
  await card(left).press("Control+Space");
  await key("Control+c");
  await left.locator(".clipboard").waitFor();
  assert.equal(
    await right.locator(".clipboard,.selection,input[type=file]").count(),
    0,
  );
  await card(right).press("Control+Space");
  await right.locator(".selection").waitFor();
  for (const k of ["Delete", "Control+x", "Control+v", "Control+z"])
    await key(k);
  await drop(right);
  await card(right).press("Shift+F10");
  await right.locator("dialog").waitFor();
  assert.doesNotMatch(
    await right.innerText(),
    /Rename|Move to|New folder|Organize|Retry failed|Upload/,
  );
  await button(right, "Preview").click();
  await page.locator(".h2fb-preview").waitFor();
  await key("Escape");
  await card(right).press("Control+k");
  await right.locator(".commands-dialog").waitFor();
  await settled(page);
  assert.doesNotMatch(
    await right.locator("dialog").innerText(),
    /Rename|Move to|New folder|Organize|Upload/,
  );
  await key("Escape");
  await toggle("edit");
  await card(right).press("Control+v");
  assert.equal(await card(right).count(), 1);
  await button(right, "New folder").click();
  await right.locator("[name=filename]").waitFor();
  await toggle("read");
  await right.locator("[name=filename]").waitFor({ state: "detached" });
  await toggle("off");
  await page.locator(".h2fb[inert]").waitFor();
  await drop(right);
  await card(right).evaluate((el) => el.focus());
  assert(!(await right.evaluate((el) => el.contains(document.activeElement))));
  await button(left, "New folder").click();
  await page.evaluate(() => window.change(1));
  await card(left).filter({ hasText: "new.txt" }).waitFor();
  assert.equal(
    await left
      .locator("dialog,.name-field,.selection,.clipboard,.folders .folder-card")
      .count(),
    0,
  );
  assert(await button(left, "Undo last change").isDisabled());
  assert.deepEqual(await page.evaluate(() => window.events), ["left"]);
  console.log(
    "Read-only preview, menus, shortcuts, drop, disabled state, two instances and dataset reset passed",
  );
} finally {
  await browser.close();
}
