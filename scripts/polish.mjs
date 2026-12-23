import assert from "node:assert/strict";
import { scenario, settled } from "./scenario.mjs";

const only = process.env.H2_TEST_CASE;
const run = (name) => !only || only === name;
const PNG = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000"><rect width="1600" height="1000" fill="teal"/></svg>')}`;

if (run("preview"))
  await scenario(
    "text previews keep the keyboard and long lines scroll",
    `const long="x".repeat(900);const texts=["one","two","three"].map((name,i)=>({id:name,name:name+".txt",parent:"root",date:9-i,body:name}));
root.render(<FileBrowser initialFiles={[...texts,{id:"long",name:"long.txt",parent:"root",date:1,body:long}]} height={600}/>);`,
    async (page, root) => {
      const name = root.locator(".viewer-bar strong");
      await root.locator('[data-entry="one"] .card').click();
      await root.locator("pre").click();
      for (const next of ["two", "three"]) {
        await page.keyboard.press("ArrowRight");
        await page.waitForFunction(
          (text) =>
            document
              .querySelector(".viewer-bar strong")
              .textContent.includes(text),
          next,
        );
      }
      await page.keyboard.press("ArrowRight");
      await root.locator("pre", { hasText: "xxx" }).click();
      await page.keyboard.press("ArrowRight");
      // Headless WebKit leaves the scrolling to the native view.
      if (page.context().browser().browserType().name() !== "webkit")
        await page.waitForFunction(
          () => document.querySelector("pre").scrollLeft > 0,
        );
      assert.match(await name.textContent(), /long/);
      await page.keyboard.press("Escape");
      await root.locator('[data-entry="one"] .card').focus();
      await page.keyboard.press("Space");
      const quick = root.locator(".quick-dialog");
      await quick.locator("pre").click();
      for (const next of ["two", "three"]) {
        await page.keyboard.press("ArrowRight");
        await quick.locator("pre", { hasText: next }).waitFor();
      }
      await page.keyboard.press("Escape");
      await quick.waitFor({ state: "detached" });
    },
  );

if (run("pan"))
  await scenario(
    "a zoomed image pans by mouse, wheel and keyboard",
    `root.render(<FileBrowser gestures={{pinch:true}} initialFiles={[{id:"p",name:"p.svg.png",mime:"image/png",parent:"root",date:2,url:${JSON.stringify(PNG)}},{id:"q",name:"q.txt",parent:"root",date:1,body:"q"}]} height={600}/>);`,
    async (page, root, button) => {
      await root.locator('[data-entry="p"] .card').click();
      const image = root.locator(".stage > img");
      await image.evaluate((img) => img.decode());
      const at = () =>
        image.evaluate((img) => {
          const [x, y] = getComputedStyle(img).translate.split(" ");
          return [parseFloat(x) || 0, parseFloat(y) || 0];
        });
      await button("Zoom image").click();
      await page.waitForFunction(
        () => getComputedStyle(document.querySelector(".stage>img")).scale > 1,
      );
      const box = await root.locator(".stage").boundingBox();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 60, y + 40, { steps: 4 });
      await page.mouse.up();
      assert.deepEqual(await at(), [60, 40]);
      assert.equal(await root.locator(".strip").count(), 1, "no expand click");
      await page.mouse.wheel(30, 20);
      await page.waitForFunction(
        () =>
          getComputedStyle(document.querySelector(".stage>img")).translate ===
          "30px 20px",
      );
      await page.keyboard.press("ArrowRight");
      assert.deepEqual(await at(), [-30, 20]);
      // The edge of the image never enters the stage.
      for (let i = 0; i < 30; i++) await page.keyboard.press("ArrowRight");
      const [right, edge] = await page.evaluate(() =>
        [".stage>img", ".stage"].map(
          (s) => document.querySelector(s).getBoundingClientRect().right,
        ),
      );
      assert(Math.abs(right - edge) < 2, `${right} ${edge}`);
      await button("Reset image zoom").click();
      assert.deepEqual(await at(), [0, 0]);
      await page.mouse.click(x, y);
      await root.locator(".strip").waitFor({ state: "detached" });
      await page.keyboard.press("Escape");
      await page.keyboard.press("ArrowRight");
      await root.locator("pre", { hasText: "q" }).waitFor();
    },
  );

if (run("touch"))
  await scenario(
    "phones reach Select all and every detail",
    `const meta=document.createElement("meta");meta.name="viewport";meta.content="width=device-width,initial-scale=1";document.head.append(meta);
const many=Array.from({length:40},(_,i)=>({id:"f"+i,name:"File "+i+".txt",parent:"root",date:100-i,size:10}));
root.render(<FileBrowser initialFiles={many} defaultView="list" detailsPanel={{defaultOpen:true}} height={700}/>);`,
    async (page, root) => {
      const main = root.locator("main");
      const covered = await main.evaluate(async (area) => {
        let bad = 0;
        const all = area.querySelector(".row.columns .check");
        for (let top = 100; top < 900; top += 6) {
          area.scrollTop = top;
          await new Promise(requestAnimationFrame);
          const box = all.getBoundingClientRect();
          const hit = document.elementFromPoint(
            box.left + box.width / 2,
            box.top + box.height / 2,
          );
          if (!all.contains(hit)) bad++;
        }
        area.scrollTop = 0;
        return bad;
      });
      assert.equal(covered, 0);
      await root.locator('[data-entry="f0"] .check').tap();
      for (const width of [390, 320]) {
        await page.setViewportSize({ width, height: 800 });
        const [last, bar] = await root.evaluate((panel) => {
          const details = panel.querySelector(".file-details");
          details.scrollTop = 1e5;
          return [
            details.querySelector("dd:last-of-type").getBoundingClientRect()
              .bottom,
            panel.querySelector(".selection").getBoundingClientRect().top,
          ];
        });
        assert(last <= bar, `${width}: ${last} ${bar}`);
      }
    },
    { isMobile: true, hasTouch: true, viewport: { width: 390, height: 800 } },
  );

if (run("notice"))
  await scenario(
    "the notification waits for its reader",
    `root.render(<FileBrowser initialFiles={files} height={600}/>);`,
    async (page, root, button) => {
      const toast = root.locator(".toast");
      await root.locator('[data-entry="a"] .card').focus();
      await root.locator('[data-entry="a"] .check').click();
      await page.keyboard.press("Delete");
      await toast.hover();
      await page.waitForTimeout(6000);
      assert(await toast.isVisible(), "hovered");
      await button("Undo").focus();
      await page.mouse.move(2, 2);
      await page.waitForTimeout(6000);
      assert(await toast.isVisible(), "focused");
      await toast.getByRole("button", { name: "Close" }).focus();
      await page.keyboard.press("Enter");
      await toast.waitFor({ state: "detached" });
      await page.keyboard.press("Control+z");
      await root.locator('[data-entry="a"]').waitFor();
      await toast.waitFor({ state: "detached", timeout: 7000 });
    },
  );

if (run("upload"))
  await scenario(
    "uploads close menus and keep the sort order",
    `const memory=new Map();const storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};window.saved=()=>JSON.parse(memory.get("polish")??"{}");
const many=Array.from({length:60},(_,i)=>({id:"f"+i,name:"File "+String(i).padStart(2,"0")+".txt",parent:"root",date:100-i,size:10}));
root.render(<FileBrowser initialFiles={many} preferences={{key:"polish",storage}} defaultView="list" height={500}/>);`,
    async (page, root) => {
      await root.getByRole("combobox", { name: "Sort" }).selectOption("name");
      await page.waitForFunction(() => window.saved().sort === "name");
      await root.locator('[data-entry="f1"]').click({ button: "right" });
      await root.getByRole("dialog").waitFor();
      await root.locator("main").evaluate((area) => {
        const data = new DataTransfer();
        data.items.add(new File(["x"], "Zebra.txt", { type: "text/plain" }));
        area.dispatchEvent(
          new DragEvent("drop", {
            bubbles: true,
            cancelable: true,
            dataTransfer: data,
          }),
        );
      });
      await root.getByRole("dialog").waitFor({ state: "detached" });
      const row = root.locator("[data-entry]", { hasText: "Zebra.txt" });
      await row.waitFor();
      assert.equal(await page.evaluate(() => window.saved().sort), "name");
      assert.equal(await row.getAttribute("aria-posinset"), "61");
      const visible = await row.evaluate((node) => {
        const area = node.closest("main").getBoundingClientRect();
        const box = node.getBoundingClientRect();
        return box.top >= area.top && box.bottom <= area.bottom;
      });
      assert(visible, "revealed");
    },
  );

if (run("drawer"))
  await scenario(
    "the folder drawer keeps focus until it closes",
    `root.render(<><button id="host">Host</button><FileBrowser initialFiles={files} height={600}/></>);`,
    async (page, root, button) => {
      await button("Open menu").click();
      const drawer = root.getByRole("dialog", { name: "Navigation" });
      await drawer.waitFor();
      const inside = () =>
        page.evaluate(() => !!document.activeElement.closest("aside"));
      for (const key of ["Tab", "Shift+Tab"])
        for (let i = 0; i < 14; i++) {
          await page.keyboard.press(key);
          assert(await inside(), key + i);
        }
      assert(await root.locator("main").evaluate((node) => node.inert));
      await page.keyboard.press("Escape");
      await drawer.waitFor({ state: "detached" });
      await settled(page);
      assert.equal(await root.locator("[inert]").count(), 0);
      assert.equal(
        await page.evaluate(() =>
          document.activeElement.getAttribute("aria-label"),
        ),
        "Open menu",
      );
    },
    { viewport: { width: 600, height: 800 } },
  );

if (run("focus"))
  await scenario(
    "copy, undo and sharing keep the user's place",
    `function App(){const [members,set]=useState([{id:"1",name:"Anna",role:"viewer"},{id:"2",name:"Ben",role:"viewer"}]);
 return <FileBrowser initialFiles={files} detailsPanel={{defaultOpen:true}} height={600} sharing={()=>({roles:[{id:"viewer",label:"Viewer"}],members,onChange:async c=>{await new Promise(r=>setTimeout(r,60));if(c.type==="remove")set(m=>m.filter(x=>x.id!==c.memberId))}})}/>}
root.render(<App/>);`,
    async (page, root, button) => {
      await root.locator('[data-entry="a"] .check').click();
      await root.locator(".file-details dl").evaluate((node) => {
        getSelection().selectAllChildren(node);
      });
      await page.keyboard.press("Control+c");
      assert.equal(await root.locator(".clipboard").count(), 0);
      await page.evaluate(() => getSelection().removeAllRanges());
      await page.keyboard.press("Control+c");
      await root.locator(".clipboard").waitFor();
      await root.getByRole("button", { name: "Clear clipboard" }).click();

      await root.locator('[data-entry="folder"] > button').first().click();
      await root.getByRole("heading", { name: "Photos" }).waitFor();
      await root
        .locator(".tree-line")
        .getByRole("button", { name: "Photos" })
        .waitFor();
      const crumb = await root
        .locator(".path > button")
        .first()
        .evaluate((node) => node.getBoundingClientRect().height);
      assert(crumb >= 24, "breadcrumb " + crumb);
      await page.keyboard.press("Alt+ArrowLeft");

      await root
        .locator('[data-entry="a"]')
        .getByRole("button", { name: /Actions|menu/i })
        .click();
      await root.getByRole("button", { name: "Manage access" }).click();
      const dialog = root.locator("dialog.sharing-dialog");
      await dialog.locator("input[type=email]").fill("kim@example.com");
      await page.keyboard.press("Enter");
      await page.waitForFunction(
        () =>
          document.activeElement.type === "email" &&
          !document.activeElement.value,
      );
      await dialog.getByRole("button", { name: /Anna/ }).focus();
      await page.keyboard.press("Enter");
      await dialog.getByText("Anna").waitFor({ state: "detached" });
      await page.waitForFunction(
        () => !!document.activeElement.closest("dialog"),
      );
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "detached" });
    },
  );

if (run("naming"))
  await scenario(
    "a refused name is explained and a renamed file keeps its date",
    `window.changes=[];root.render(<FileBrowser initialFiles={[...files,{id:"long",name:"n".repeat(160)+".txt",parent:"root",date:1}]} onFileAction={a=>window.changes.push(a.nextFiles)} height={600}/>);`,
    async (page, root, button) => {
      const edit = async (id, name) => {
        await root.locator(`[data-entry="${id}"]`).click({ button: "right" });
        await root.getByRole("button", { name: "Rename", exact: true }).click();
        await root.locator(".name-field input").fill(name);
      };
      await edit("a", "Beta.png");
      await root.locator(".heading").click();
      await root.locator(".toast", { hasText: "already" }).waitFor();
      await edit("a", "..");
      await page.keyboard.press("Enter");
      await root.locator(".name-field [role=alert]").waitFor();
      await page.keyboard.press("Escape");
      await edit("a", "Gamma.txt");
      await page.keyboard.press("Enter");
      await root.getByText("Gamma.txt").first().waitFor();
      assert.equal(
        await page.evaluate(
          () => window.changes.at(-1).find((x) => x.id === "a").date,
        ),
        3,
      );
      await edit("long", "n".repeat(159) + ".txt");
      await page.keyboard.press("Enter");
      await root.locator(".name-field").waitFor({ state: "detached" });
    },
  );

if (run("host"))
  await scenario(
    "host styles, scaling, errors and catalogs leave the panel intact",
    `window.logs=[];const log=console.error;console.error=(...a)=>{window.logs.push(String(a[0]));};
const style=document.createElement("style");style.textContent="h1,h2,h3,h4{font-size:inherit;font-weight:inherit}input{display:block}";document.head.append(style);
const memory=new Map();const storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};window.saved=()=>JSON.parse(memory.get("p2")??"{}");window.addEventListener("error",e=>{window.logs.push(String(e.error));e.preventDefault()});
root.render(<><div id="scale" style={{transform:"scale(.8)",transformOrigin:"0 0"}}><FileBrowser initialFiles={files} height={500}/></div>
<div id="zoom" style={{zoom:1.25,width:800}}><FileBrowser initialFiles={files} height={500}/></div>
<FileBrowser initialFiles={files} height={500} locale="ko_KR" translations={{ko_KR:{languageName:"X",files:"Y"}}} onFileAction={()=>{throw Error("host")}}/>
<FileBrowser ref={r=>{window.api=r}} initialFiles={files} height={500} appearance={{theme:"light",reduceMotion:false}} preferences={{key:"p2",storage}}/></>);`,
    async (page) => {
      const panels = page.locator(".h2fb");
      assert.equal(
        await panels
          .first()
          .locator("h1")
          .evaluate((node) => getComputedStyle(node).fontWeight),
        "700",
      );
      assert.equal(
        await panels.first().locator("input[type=file]").isVisible(),
        false,
      );
      for (const i of [0, 1]) {
        const card = panels.nth(i).locator('[data-entry="a"]');
        await card.scrollIntoViewIfNeeded();
        const box = await card.boundingBox();
        const x = Math.round(box.x + 40);
        const y = Math.round(box.y + 30);
        await page.mouse.click(x, y, { button: "right" });
        const dialog = panels.nth(i).locator("dialog[open]");
        await dialog.waitFor();
        await dialog.evaluate((node) =>
          Promise.all(node.getAnimations().map((a) => a.finished)),
        );
        const at = await dialog.boundingBox();
        const panel = await panels.nth(i).boundingBox();
        const left = Math.min(x, panel.x + panel.width - 8 - at.width);
        assert(Math.abs(at.x - left) < 3, `menu ${i}: ${at.x} ${left}`);
        await page.keyboard.press("Escape");
        await panels.nth(i).locator('[data-entry="a"] .card').focus();
        await page.keyboard.press("Control+k");
        await settled(page);
        await dialog.waitFor();
        await dialog.evaluate((node) =>
          Promise.all(node.getAnimations().map((a) => a.finished)),
        );
        const palette = await dialog.boundingBox();
        const middle = palette.x + palette.width / 2;
        const right = Math.min(1280, panel.x + panel.width);
        assert(
          Math.abs(middle - (panel.x + right) / 2) < 12,
          `palette ${i}: ${middle}`,
        );
        await page.keyboard.press("Escape");
      }
      const third = panels.nth(2);
      assert.equal(await third.getAttribute("lang"), "en");
      assert(
        (await page.evaluate(() => window.logs)).some((l) =>
          l.includes("ko_KR"),
        ),
      );
      await third.locator('[data-entry="a"] .check').click();
      await page.keyboard.press("Delete");
      // WebKit hides the message of an error from an inline page.
      await page.waitForFunction(() => window.logs.length > 1);
      await third.locator('[data-entry="a"]').waitFor({ state: "detached" });

      const last = panels.nth(3);
      await page.evaluate(() => window.api.resetPreferences());
      await page.waitForTimeout(50);
      await last
        .getByRole("button", { name: "List view", exact: true })
        .click();
      await page.waitForFunction(() => window.saved().view === "list");
    },
  );

if (run("contrast"))
  await scenario(
    "forced colors show a check only on selected files",
    `root.render(<FileBrowser initialFiles={files} defaultView="list" height={500}/>);`,
    async (page, root) => {
      await page.emulateMedia({ forcedColors: "active" });
      await root.locator('[data-entry="a"] .check').click();
      const marks = await root
        .locator(".row .check svg")
        .evaluateAll(
          (nodes) =>
            nodes.filter(
              (node) =>
                getComputedStyle(node).visibility === "visible" &&
                getComputedStyle(node).display !== "none",
            ).length,
        );
      assert.equal(marks, 1);
    },
  );

if (run("trash"))
  await scenario(
    "undo returns to the trashed folder and Trash keeps its counts",
    `root.render(<FileBrowser initialFiles={files} height={600}/>);`,
    async (page, root, button) => {
      await root
        .getByRole("button", { name: "Column view", exact: true })
        .click();
      await root.locator('[data-entry="folder"] .branch-name').click();
      await root.locator('[data-entry="c"]').waitFor();
      await root.locator('[data-entry="folder"] .check').click();
      await page.keyboard.press("Delete");
      await root
        .locator('[data-entry="folder"]')
        .waitFor({ state: "detached" });
      await page.keyboard.press("Control+z");
      await root.locator('[data-entry="c"]').waitFor();
      await root.locator('[data-entry="folder"] .check').click();
      await page.keyboard.press("Delete");
      await root
        .getByRole("button", { name: "Grid view", exact: true })
        .click();
      await root.locator("nav").getByRole("button", { name: "Trash" }).click();
      await root
        .locator('[data-entry="folder"]', { hasText: "1 item" })
        .waitFor();
    },
  );
