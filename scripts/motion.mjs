import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";
const photo =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Cpath fill='salmon' d='M0 0h8v8H0z'/%3E%3C/svg%3E";
await scenario(
  "optional thumbnail round trip, preview focus, isolation and reduced motion",
  `import { MotionFileBrowser } from "h2-react-file-browser/motion";
  const images=[{id:"test-image",parent:"root",name:"Test image",image:true,mime:"image/svg+xml",url:${JSON.stringify(photo)},date:2}];
  root.render(<><MotionFileBrowser initialFiles={images} height={500}/>
  <MotionFileBrowser initialFiles={images} defaultAppearance={{reduceMotion:true}} height={360}/></>);`,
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
    assert.equal(await root.getAttribute("data-h2-motion"), null);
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
