import assert from "node:assert/strict";
import { scenario, settled } from "./scenario.mjs";
const photo =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Cpath fill='salmon' d='M0 0h8v8H0z'/%3E%3C/svg%3E";
await scenario(
  "thumbnail round trip, preview focus, isolation and reduced motion",
  `const images=[{id:"test-image",parent:"root",name:"Test image",image:true,mime:"image/svg+xml",url:${JSON.stringify(photo)},date:2}];
  root.render(<><FileBrowser initialFiles={images} height={500}/>
  <FileBrowser initialFiles={images} defaultAppearance={{reduceMotion:true}} height={360}/></>);`,
  async (page, root) => {
    const card = root.locator(".card");
    const stage = root.locator(".stage");
    await page.waitForFunction(
      () => document.querySelector(".card img")?.naturalWidth,
    );
    await card.click();
    await stage.waitFor();
    await root.locator(".motion-image").waitFor();
    await root.locator(".motion-image").waitFor({ state: "detached" });
    await page.keyboard.press("Escape");
    await card.waitFor();
    await root.locator(".motion-image").waitFor();
    assert.equal(
      await card.evaluate((node) => node === document.activeElement),
      true,
    );
    const reduced = page.locator(".h2fb").nth(1);
    const entrance = (scope) =>
      scope.locator("article").first().evaluate((e) => getComputedStyle(e).animationName);
    assert.equal(await entrance(root), "h2fb-rise");
    assert.equal(await entrance(reduced), "none");
    await reduced.locator(".card").click();
    await reduced.locator(".stage").waitFor();
    assert.equal(await reduced.locator(".motion-image").count(), 0);
    assert.equal(await reduced.getAttribute("data-motion"), "reduced");
    assert.equal(await root.locator(".lightbox:not([data-leaving])").count(), 0);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await root.and(page.locator('[data-motion="reduced"]')).waitFor();
    assert.equal(await root.locator(".motion-image").count(), 0);
    assert.equal(await entrance(root), "none");
    const surface = (selector, property, pseudo) =>
      root.locator(selector).first().evaluate(
        (e, [prop, pseudo]) => getComputedStyle(e, pseudo)[prop],
        [property, pseudo],
      );
    assert.equal(await surface(".library > main", "borderRadius"), "22px");
    await root.locator(".switch .icon").nth(1).click();
    assert.equal(await surface(".switch", "translate", "::before"), "calc(100% + 2px)");
  },
);

// Animation names stay readable after an animation ends, so nothing here is timed.
const animated = (scope, selector) =>
  scope
    .locator(selector)
    .first()
    .evaluate((e) => getComputedStyle(e).animationName);
await scenario(
  "text previews, dialogs and panels animate, and motion={false} stops all of it",
  `import { MotionFileBrowser } from "h2-react-file-browser/motion";
  window.played=[];
  const animate=Element.prototype.animate;
  Element.prototype.animate=function(frames,options){window.played.push([this.className||this.tagName,frames[0]]);return animate.call(this,frames,options)};
  root.render(<><FileBrowser initialFiles={files} height={500}/><MotionFileBrowser motion={false} initialFiles={files} height={500}/></>);`,
  async (page, root) => {
    const still = page.locator(".h2fb").nth(1);
    const frames = () =>
      page.evaluate(
        () =>
          new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(done)),
          ),
      );
    for (const [scope, on] of [
      [root, true],
      [still, false],
    ]) {
      const name = (value) => (on ? value : "none");
      // View transitions start in the next frame.
      await frames();
      await page.evaluate(() => (window.played.length = 0));
      await scope.locator('[data-entry="a"] .card').click();
      await scope.locator(".stage .paper").waitFor();
      if (on)
        await page.waitForFunction(() =>
          window.played.some(
            ([node, from]) =>
              String(node).includes("paper") &&
              from.transform === "scale(0.9)" &&
              /px/.test(from.transformOrigin),
          ),
        );
      assert.equal(await animated(scope, ".stage .paper"), name("h2fb-preview"));
      assert.equal(await animated(scope, ".lightbox .info"), name("h2fb-slide"));
      await page.keyboard.press("Escape");
      await scope.locator('[data-entry="a"] .card').focus();
      await page.keyboard.press("Space");
      await scope.locator(".quick-dialog").waitFor();
      assert.equal(await animated(scope, ".quick-dialog"), name("h2fb-dialog"));
      await page.keyboard.press("Escape");
      await scope.locator('[data-entry="a"] .check').click();
      assert.equal(await animated(scope, ".selection"), name("h2fb-lift"));
      await scope.locator('[data-entry="folder"] button').first().click();
      await scope.locator("h1").filter({ hasText: "Photos" }).waitFor();
      await frames();
      if (!on)
        assert.deepEqual(await page.evaluate(() => window.played), []);
    }
  },
);
await scenario(
  "the view switch follows the reading direction in a compact panel",
  `root.render(<FileBrowser initialFiles={files} compact direction="rtl" height={420} defaultAppearance={{reduceMotion:true}}/>);`,
  async (page, root) => {
    await root.locator(".switch .icon").nth(1).click();
    assert.equal(
      await root
        .locator(".switch")
        .evaluate((e) => getComputedStyle(e, "::before").translate),
      "calc(-100% - 2px)",
    );
  },
);
await scenario(
  "a browser without Web Animations still opens previews",
  `delete Element.prototype.animate;
  root.render(<FileBrowser initialFiles={files} height={500}/>);`,
  async (page, root) => {
    await root.locator('[data-entry="a"] .card').click();
    await root.locator(".stage .paper").waitFor();
    await page.keyboard.press("Escape");
    await root.locator('[data-entry="a"] .card').waitFor();
  },
);
// Records each closed surface that comes back to animate, and where it does.
const watch = `window.left=[];
  // Closing a menu restores the page scroll, so only modal dialogs stay put on screen.
  window.place=(node)=>{
    const {x,y,width,height}=node.getBoundingClientRect();
    const last=[...node.querySelectorAll("button")].at(-1)?.getBoundingClientRect()??{x,y};
    const from=node.matches(":modal, :popover-open")?{x:0,y:0}:node.closest(".h2fb").getBoundingClientRect();
    return [x-from.x,y-from.y,width,height,last.x-from.x,last.y-from.y];
  };
  new MutationObserver((records)=>{for(const {addedNodes} of records)for(const node of addedNodes)if(node.dataset?.leaving!==undefined){
    const within=()=>node.getBoundingClientRect().y-node.parentElement.getBoundingClientRect().y;
    // Later effects must not move it, so look again once they have started.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{entry.later=node.isConnected?within():"gone"}));
    const entry={within:within(),name:node.className||node.localName,box:window.place(node),inert:node.inert,hidden:node.ariaHidden,animation:getComputedStyle(node).animationName,modal:node.matches(":popover-open"),panel:[...document.querySelectorAll(".h2fb")].indexOf(node.closest(".h2fb"))};
    window.left.push(entry);
  }}).observe(document,{childList:true,subtree:true});`;
await scenario(
  "closing plays each entrance in reverse, in place and out of reach",
  `import { MotionFileBrowser } from "h2-react-file-browser/motion";
  ${watch}
  root.render(<StrictMode><FileBrowser initialFiles={files} height={560} panels={{details:true}}/>
  <MotionFileBrowser motion={false} initialFiles={files} height={560}/>
  <FileBrowser compact initialFiles={files} height={420}/></StrictMode>);`,
  async (page, root) => {
    const still = page.locator(".h2fb").nth(1);
    const small = page.locator(".h2fb").nth(2);
    /** Closes a surface and checks what stays behind, then that it goes away. */
    async function closes(scope, selector, animation, close) {
      const surface = scope.locator(`${selector}:not([data-leaving])`).first();
      await surface.waitFor();
      await settled(page);
      const box = await surface.evaluate((e) => window.place(e));
      await page.evaluate(() => (window.left.length = 0));
      await close();
      await surface.waitFor({ state: "detached" });
      await page.waitForFunction(() => !document.querySelector("[data-leaving]"));
      const left = await page.evaluate(() => window.left);
      const own = left.find((x) => x.animation === animation);
      assert.ok(own, `${selector}: ${JSON.stringify(left)}`);
      assert.ok(left.every((x) => x.inert && x.hidden === "true"));
      own.box.forEach((n, i) =>
        assert.ok(Math.abs(n - box[i]) < 1, `${selector} ${own.box} != ${box}`),
      );
      return own;
    }
    const escape = () => page.keyboard.press("Escape");
    const card = root.locator('[data-entry="a"] .card');
    await card.click();
    await closes(root, ".lightbox", "h2fb-enter", escape);
    await card.focus();
    await page.keyboard.press("Space");
    const quick = await closes(root, ".quick-dialog", "h2fb-dialog", escape);
    assert.equal(quick.modal, true);
    assert.equal(
      await card.evaluate((node) => node === document.activeElement),
      true,
    );
    await root.locator('[data-entry="a"] .check').click();
    await closes(root, ".selection", "h2fb-lift", () =>
      root.locator(".selection .icon").first().click(),
    );
    await card.click({ button: "right" });
    await closes(root, "dialog[data-pointer]", "h2fb-popover", escape);
    // Opening scrolls the page here, and closing scrolls it back.
    await page.evaluate(() => scrollTo(0, 208));
    await card.click({ button: "right" });
    await closes(root, "dialog[data-pointer]", "h2fb-popover", escape);
    // Leaving a folder slides the whole list, which must not carry the column away.
    await root.locator(".switch .icon").nth(2).click();
    await root.locator('[data-entry="folder"] .branch-name').first().click();
    await root.locator(".pane").nth(1).waitFor();
    await settled(page);
    const top = await root
      .locator(".pane")
      .nth(1)
      .evaluate((e) => e.offsetTop);
    await page.evaluate(() => (window.left.length = 0));
    await root.locator("aside button").filter({ hasText: "All files" }).click();
    await page.waitForFunction(() => window.left.at(-1)?.later !== undefined);
    const column = await page.evaluate(() => window.left[0]);
    assert.equal(column.animation, "h2fb-slide");
    for (const y of [column.within, column.later])
      assert.ok(Math.abs(y - top) < 2, `${top} ${JSON.stringify(column)}`);
    // The drawer only changes its class, so a copy leaves.
    await small.locator(".folder-menu").click();
    await small.locator("aside.shown").waitFor();
    await settled(page);
    await page.evaluate(() => (window.left.length = 0));
    await escape();
    await page.waitForFunction(() => window.left.length === 2);
    await page.waitForFunction(() => !document.querySelector("[data-leaving]"));
    assert.deepEqual(
      await page.evaluate(() => window.left.map((x) => x.animation)),
      ["h2fb-enter", "h2fb-slide"],
    );
    assert.equal(await small.locator("aside").count(), 1);
    // Nothing comes back where motion is off.
    await page.evaluate(() => (window.left.length = 0));
    await still.locator('[data-entry="a"] .card').click();
    await still.locator(".stage").waitFor();
    await escape();
    await still.locator('[data-entry="a"] .card').focus();
    await page.keyboard.press("Space");
    await still.locator(".quick-dialog").waitFor();
    await escape();
    await still.locator(".quick-dialog").waitFor({ state: "detached" });
    assert.deepEqual(await page.evaluate(() => window.left), []);
  },
  { dev: true },
);
