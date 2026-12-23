import { browsers, fixture } from "./browser.mjs";
import assert from "node:assert/strict";
/** Waits for entrance animations, before a test measures final positions. */
export const settled = (page) =>
  page.evaluate(async () => {
    const frame = () => new Promise((done) => requestAnimationFrame(done));
    await frame();
    await frame();
    await Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect.getTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => {})),
    );
  });
export async function scenario(name, jsx, exercise, { dev, ...context } = {}) {
  const mount = await fixture(
    `
 const files=[
 {id:"folder",name:"Photos",folder:true,parent:"root",date:1},
 {id:"a",name:"Alpha.txt",body:"Alpha",parent:"root",date:3,size:5,mime:"text/plain",metadata:{owner:"Zoe"}},
 {id:"b",name:"Beta.png",parent:"root",date:2,size:8,mime:"image/png",metadata:{owner:"Amy"}},
 {id:"c",name:"Child.jpg",parent:"folder",date:4,mime:"image/jpeg"}];
 ${jsx}`,
    dev,
  );
  for (const engine of process.env.H2_TEST_ENGINE
    ? [process.env.H2_TEST_ENGINE]
    : ["chromium", "firefox", "webkit"]) {
    // Firefox has no mobile emulation.
    if (context.isMobile && engine === "firefox") continue;
    const browser = await browsers[engine].launch();
    try {
      const page = await browser.newPage({
        viewport: { width: 1280, height: 840 },
        ...context,
      });
      // CI runners can stall for seconds. A failure only takes longer there.
      page.setDefaultTimeout(process.env.CI ? 15000 : 4000);
      const errors = [];
      page.on("pageerror", (err) => errors.push(err.message));
      await mount(page);
      const root = page.locator(".h2fb").first();
      await exercise(page, root, (name) =>
        root.getByRole("button", { name, exact: true }),
      );
      assert.deepEqual(errors, []);
      console.log(engine, name, "passed");
    } finally {
      await browser.close();
    }
  }
}
