import { browsers, fixture } from "./browser.mjs";
import { settled } from "./scenario.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const image = readFileSync("apps/playground/assets/0.jpg", "base64");
const mount = await fixture(`
 const seed=[{id:"f",parent:"root",name:"Folder",folder:true,color:"orange",date:1},
 {id:"a",parent:"root",name:"A.jpg",image:true,date:2,star:true,tag:1,url:"data:image/jpeg;base64,${image}"},
 {id:"b",parent:"root",name:"B.txt",deleted:true,date:3}];
 window.events=[];
 function App(){
  const [props,set]=useState({});
  window.set=set;
  return <div style={{display:"grid",gridTemplateColumns:"1fr 1fr"}}>
    <FileBrowser initialFiles={seed} {...props} onFileAction={e=>window.events.push(e.type)}/>
    <FileBrowser files={seed} locale="ko" features={{favorites:false,tags:false,trash:false,colors:false}} onFileAction={e=>window.events.push(e.type)} />
  </div>
 }
 root.render(<App/>);
`);
const browser = await browsers.chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 2600, height: 840 },
    hasTouch: true,
  });
  page.setDefaultTimeout(4000);
  await mount(page);
  const left = page.locator(".h2fb").first(),
    right = page.locator(".h2fb").last();
  const set = async (props) =>
    page.evaluate(async (p) => {
      window.set(p);
      await new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r)),
      );
    }, props);
  const key = (k) => page.keyboard.press(k);
  const button = (name, host = left) =>
    host.getByRole("button", { name, exact: true });
  const card = left.locator(".card");
  const events = () => page.evaluate(() => window.events);
  const allOff = {
    features: { trash: false, tags: false, colors: false, favorites: false },
  };
  assert.equal(await left.locator(".star").count(), 1);
  assert.equal(await right.locator(".star,.dot,.orange").count(), 0);
  await button("A.jpg 메뉴", right).tap();
  assert.doesNotMatch(
    await right.locator("dialog").innerText(),
    /즐겨찾기|태그|휴지통/,
  );
  await key("Escape");
  await right.locator(".card").press("Control+Space");
  await key("Delete");
  assert.deepEqual(await events(), []);
  await button("Favorites").click();
  await set({ features: { favorites: false } });
  assert.equal(await left.locator("h1").innerText(), "All files");
  assert.equal(await left.locator(".star").count(), 0);
  assert(await button("Trash").isVisible());
  await button("Actions for A.jpg").click();
  await button("Change tag").click();
  await set({ features: { tags: false } });
  await settled(page);
  assert.equal(await left.locator("dialog,.dot").count(), 0);
  assert.equal(await left.locator(".star").count(), 1);
  await card.click();
  await left.locator(".palette button").first().waitFor();
  await set({ features: { colors: false } });
  assert.equal(await left.locator(".palette,.dot").count(), 0);
  await left.getByText("Approved", { exact: true }).waitFor();
  await key("Escape");
  await left.locator(".folder-art.neutral").waitFor();
  await button("Trash").click();
  await left.getByText("B.txt", { exact: true }).waitFor();
  await set(allOff);
  await card.press("Control+Space");
  await key("Delete");
  await settled(page);
  assert.doesNotMatch(await left.innerText(), /Delete|Trash|Favorites|Tags/);
  await key("Control+k");
  assert.doesNotMatch(
    await left.locator("dialog").innerText(),
    /Trash|Favorites/,
  );
  await key("Escape");
  await card.press("Shift+F10");
  await settled(page);
  assert.doesNotMatch(
    await left.locator("dialog").innerText(),
    /favorites|tag|trash/i,
  );
  await key("Escape");
  assert.deepEqual(await events(), []);
  await set({});
  await card.press("Delete");
  await left.locator(".card").waitFor({ state: "detached" });
  await set({ features: { trash: false } });
  assert(await button("Undo last change").isDisabled());
  await left.press("Control+z");
  assert.deepEqual(await events(), ["trash"]);
  await set({});
  await button("Undo last change").click();
  await left.locator(".star").waitFor();
  await set({ ...allOff, readOnly: true });
  assert.equal(await button("New folder").count(), 0);
  await set({ ...allOff, disabled: true });
  assert.equal(await left.getAttribute("inert"), "");
  assert.deepEqual(await events(), ["trash", "undo"]);
  console.log(
    "Independent feature toggles, keyboard, touch, localization, history and both ownership modes passed",
  );
} finally {
  await browser.close();
}
