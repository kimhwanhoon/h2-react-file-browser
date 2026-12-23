import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";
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
    assert.equal(await root.locator(".stage").count(), 0);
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
