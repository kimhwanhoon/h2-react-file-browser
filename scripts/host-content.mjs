import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";

const only = process.env.H2_TEST_CASE;
const run = (name) => !only || only === name;
const SVG = (color) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="60" height="40"><rect width="60" height="40" fill="${color}"/></svg>`)}`;

if (run("errors"))
  await scenario(
    "errors in host render functions stay inside the panel",
    `window.logged=0;console.error=()=>window.logged++;
const fail=()=>{throw Error("host")};const Bad=()=>fail();
const cases=[{renderFileCard:fail},{renderFileCard:()=><Bad/>},{renderFileBadge:fail},{renderFileFooter:()=><Bad/>},{renderFolderCard:fail},{fileIcon:fail},{fileIcon:()=><Bad/>},
 {defaultView:"list",columns:[{key:"name"},{key:"x",label:"X",render:fail}]},{toolbar:{actions:fail}},{plugins:[{id:"p",toolbar:fail,itemMenu:fail}]},{getPermissions:fail},{slots:{header:Bad}},
 {detailsPanel:{defaultOpen:true,render:fail}}];
root.render(<><p id="host">Host</p>{cases.map((props,i)=><FileBrowser key={i} initialFiles={files} height={420} {...props}/>)}</>);`,
    async (page) => {
      await page.locator("#host").waitFor();
      const panels = page.locator(".h2fb");
      assert.equal(await panels.count(), 13);
      for (let i = 0; i < 13; i++)
        assert.equal(
          await panels.nth(i).locator('main [data-entry="a"]').count(),
          1,
          "panel " + i,
        );
      assert((await page.evaluate(() => window.logged)) > 0);
      // Without an answer about permissions, editing stays closed.
      const locked = panels.nth(10);
      await locked.locator('[data-entry="a"]').click({ button: "right" });
      await locked.getByRole("dialog").waitFor();
      for (const name of ["Rename", "Cut", "Download"])
        assert.equal(
          await locked.getByRole("button", { name, exact: true }).count(),
          0,
          name,
        );
      await page.keyboard.press("Escape");
      const details = panels.nth(12);
      await details.locator('[data-entry="a"] .check').click();
      await details.locator(".file-details dl").waitFor();
    },
  );

const keyboard = async (page, panel, place) => {
  const active = () =>
    panel.evaluate((node) => {
      const at = node.getRootNode().activeElement;
      return at?.placeholder ?? at?.textContent;
    });
  await panel.locator('[data-entry="a"] .card').focus();
  await page.keyboard.press("Control+a");
  await panel.locator(".selection").waitFor();
  await page.keyboard.press("Escape");
  await panel.locator(".selection").waitFor({ state: "detached" });
  await page.keyboard.press("/");
  assert.equal(await active(), "Search files", place);
  await page.keyboard.press("Escape");
  await panel.locator('[data-entry="a"] .card').focus();
  await page.keyboard.press("Control+k");
  await panel.getByRole("combobox", { name: "Find a command" }).waitFor();
  await page.keyboard.press("Escape");
  await panel.locator('[data-entry="a"]').click({ button: "right" });
  const first = await active();
  await page.keyboard.press("ArrowDown");
  const second = await active();
  assert.notEqual(second, first, place);
  await page.keyboard.press("ArrowUp");
  assert.equal(await active(), first, place);
  // A press inside the menu reaches its button.
  await panel.getByRole("button", { name: "Cut", exact: true }).click();
  await panel.locator(".clipboard").waitFor();
  await panel.locator('[data-entry="a"] .check').click();
  await page.keyboard.press("Delete");
  await panel.locator('[data-entry="a"]').waitFor({ state: "detached" });
  await page.keyboard.press("Control+z");
  await panel.locator('[data-entry="a"]').waitFor();
};
if (run("shadow"))
  await scenario(
    "shortcuts and menus work in a shadow root",
    `const host=document.createElement("div");document.body.append(host);const shadow=host.attachShadow({mode:"open"});
for(const style of document.querySelectorAll("style"))shadow.append(style.cloneNode(true));
const mount=document.createElement("div");shadow.append(mount);createRoot(mount).render(<FileBrowser initialFiles={files} height={600}/>);`,
    (page, root) => keyboard(page, root, "shadow"),
  );
if (run("frame"))
  await scenario(
    "shortcuts and menus work through a portal into a frame",
    `import {createPortal} from "react-dom";
function App(){const [body,set]=useState();return <><FileBrowser initialFiles={[]} height={200}/><iframe id="frame" style={{width:1200,height:700}} ref={node=>{if(node&&!body){const doc=node.contentDocument;for(const style of document.querySelectorAll("style"))doc.head.append(doc.importNode(style,true));set(doc.body)}}}/>{body&&createPortal(<FileBrowser initialFiles={files} height={600}/>,body)}</>}
root.render(<App/>);`,
    (page) =>
      keyboard(page, page.frameLocator("#frame").locator(".h2fb"), "frame"),
  );

if (run("previews"))
  await scenario(
    "hosts render other types, change limits and retry previews",
    `const big=300*1024*1024;window.requests=[];let fails=true;
window.fetch=async(url,init)=>{window.requests.push([url,init.credentials]);if(fails)throw Error("offline");return new Response("remote text")};
window.recover=()=>{fails=false};
const list=[{id:"doc",name:"Plan.docx",parent:"root",date:9},{id:"video",name:"Long.mp4",size:big,url:"data:,",parent:"root",date:8,thumbnailUrl:${JSON.stringify(SVG("teal"))}},
 {id:"text",name:"Notes.txt",url:"https://example.com/notes.txt",parent:"root",date:7},{id:"slow",name:"Slow.png",url:"https://example.com/slow.png",thumbnailUrl:${JSON.stringify(SVG("red"))},parent:"root",date:6}];
root.render(<FileBrowser initialFiles={list} height={600} hoverPreview={{delay:100}} previewLimits={{video:Infinity}} previewRequest={()=>({credentials:"include"})}
 renderers={{other:({item})=><b id="office">Office {item.name}</b>,video:({item})=><b id="player">Player {item.name}</b>}}/>);`,
    async (page, root) => {
      const open = async (id) => {
        await page.keyboard.press("Escape");
        await root.locator(`[data-entry="${id}"] .card`).click();
      };
      assert.match(
        await root.locator('[data-entry="video"] img').getAttribute("src"),
        /teal/,
      );
      // The hover preview uses the small image.
      let original = 0;
      await page.route("https://example.com/slow.png", async (route) => {
        original++;
        await new Promise((done) => setTimeout(done, 900));
        await route.fulfill({
          contentType: "image/svg+xml",
          body: decodeURIComponent(SVG("blue").split(",")[1]),
        });
      });
      // locator.hover() may scroll, which dismisses the preview.
      const card = root.locator('[data-entry="slow"] .card');
      await card.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      const box = await card.boundingBox();
      await page.mouse.move(box.x + 20, box.y + 20);
      await root.locator(".hover-preview img").waitFor();
      assert.equal(original, 0);
      await root.locator('[data-entry="doc"] .card').click();
      await root.locator("#office", { hasText: "Plan.docx" }).waitFor();
      await open("video");
      await root.locator("#player").waitFor();
      await open("text");
      const retry = root.getByRole("button", { name: "Try again" });
      await retry.waitFor();
      await page.evaluate(() => window.recover());
      await retry.click();
      await root.locator("pre", { hasText: "remote text" }).waitFor();
      assert.deepEqual(await page.evaluate(() => window.requests.at(-1)), [
        "https://example.com/notes.txt",
        "include",
      ]);
      await open("slow");
      await root.locator(".image-loading").waitFor();
      await root.locator(".image-loading").waitFor({ state: "detached" });
      assert.equal(original, 1);
    },
  );

if (run("uploads"))
  await scenario(
    "uploads name rejections, accept pasted files and keep their date",
    `window.added=[];root.render(<FileBrowser initialFiles={files} height={600} uploadOptions={{accept:[".txt"],maxFileSize:20}} onFileAction={a=>window.added.push(...a.nextFiles.filter(f=>a.ids.includes(f.id)))}/>);`,
    async (page, root) => {
      const paste = (selector) =>
        root.evaluate((panel, target) => {
          const data = new DataTransfer();
          data.items.add(
            new File(["old"], "Old.txt", {
              type: "text/plain",
              lastModified: Date.UTC(2015, 4, 5),
            }),
          );
          data.items.add(new File(["x"], "virus.exe"));
          data.items.add(new File(["x".repeat(30)], "Large.txt"));
          const event = new ClipboardEvent("paste", {
            bubbles: true,
            cancelable: true,
          });
          Object.defineProperty(event, "clipboardData", { value: data });
          panel.querySelector(target).dispatchEvent(event);
        }, selector);
      await paste(".search input");
      assert.equal(await page.evaluate(() => window.added.length), 0);
      await paste("main");
      await root.locator("main [data-entry]", { hasText: "Old.txt" }).waitFor();
      const [file] = await page.evaluate(() => window.added);
      assert.equal(file.date, Date.UTC(2015, 4, 5));
      const notice = await root.locator(".toast").textContent();
      assert.match(notice, /virus\.exe \(type not allowed\)/);
      assert.match(notice, /Large\.txt \(too large\)/);
    },
  );

if (run("announce"))
  await scenario(
    "search results and folders are announced, and smart views do not create",
    `root.render(<FileBrowser initialFiles={files} height={600}/>);`,
    async (page, root, button) => {
      const spoken = (text) =>
        root
          .locator('.selection-status[role="status"]', { hasText: text })
          .waitFor({ state: "attached" });
      await root.getByPlaceholder("Search files").fill("a");
      await spoken(/Search results · 2 items/);
      await page.keyboard.press("Escape");
      await root.locator('[data-entry="folder"] > button').first().click();
      await spoken("Photos");
      for (const place of ["Recent", "Favorites", "In review", "Trash"]) {
        await root
          .locator("aside")
          .getByRole("button", { name: place, exact: true })
          .click();
        await spoken(place);
        assert.equal(await button("New folder").count(), 0, place);
        assert.equal(await button("Upload").count(), 0, place);
      }
      await button("Organize").click();
      await root.getByRole("combobox", { name: "Source" }).waitFor();
      assert.equal(await button("New folder").count(), 0, "Organize");
    },
  );

if (run("numbering"))
  await scenario(
    "bulk rename numbers files in the listed order",
    `window.names=[];const photos=[3,1,2].map(n=>({id:"p"+n,name:"photo"+n+".jpg",parent:"root",date:n}));
root.render(<FileBrowser initialFiles={photos} sort="name" bulkRename defaultView="list" height={600} onFileAction={a=>window.names=a.names?[...a.names]:[]}/>);`,
    async (page, root) => {
      for (const id of ["p3", "p1", "p2"])
        await root.locator(`[data-entry="${id}"] .check`).click();
      await root.getByRole("button", { name: "Rename multiple items" }).click();
      const dialog = root.locator("dialog");
      await dialog.getByLabel("Find").fill("photo");
      await dialog.getByLabel("Replace").fill("trip");
      await dialog.locator('input[type="number"]').first().fill("9");
      await dialog.getByLabel("Digits").fill("3");
      await page.keyboard.press("Enter");
      await dialog.waitFor({ state: "detached" });
      assert.deepEqual(await page.evaluate(() => window.names), [
        ["p1", "trip1-009.jpg"],
        ["p2", "trip2-010.jpg"],
        ["p3", "trip3-011.jpg"],
      ]);
    },
  );
