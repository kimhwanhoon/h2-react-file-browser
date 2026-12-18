import { browsers, fixture } from "./browser.mjs";
import assert from "node:assert/strict";
const mount = await fixture(`
 const files=Array.from({length:10000},(_,i)=>({id:String(i),parent:"root",name:"File "+i+".txt",body:"Sample",date:10000-i,size:1024}));
 window.start=performance.now();
 root.render(<FileManager initialFiles={files} defaultView="list"/>);
 const observer=new MutationObserver(()=>{
 if(!document.querySelector(".row-name"))return;
 observer.disconnect();
 requestAnimationFrame(()=>requestAnimationFrame(()=>window.ready=performance.now()-window.start));
 });
 observer.observe(document.getElementById("root"),{childList:true});
`);
const browser = await browsers.chromium.launch();
try {
  console.log(browser.version());
  for (let run = 0; run < 3; run++) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    });
    page.setDefaultTimeout(5000);
    await mount(page);
    await page.waitForFunction(() => window.ready);
    console.log(
      await page.evaluate(async () => {
        const main = document.querySelector("main");
        const frame = () =>
          new Promise((resolve) => requestAnimationFrame(resolve));
        const times = [];
        for (let i = 1; i <= 30; i++) {
          const start = performance.now();
          main.scrollTop = (i * (main.scrollHeight - main.clientHeight)) / 30;
          await frame();
          await frame();
          times.push(performance.now() - start);
        }
        times.sort((a, b) => a - b);
        return {
          renderMs: Math.round(window.ready),
          scrollMedianMs: Math.round(times[15]),
          scrollP95Ms: Math.round(times[28]),
          mounted: document.querySelectorAll(".row-name").length,
        };
      }),
    );
    await page.locator('[data-entry="9999"]').waitFor();
    if (run === 0 && process.argv.includes("--verify")) {
      const row = page.locator('[data-entry="9999"] .row-name');
      await row.press("Control+Space");
      await row.press("Home");
      await page.locator('[data-entry="0"] .row-name:focus').waitFor();
      await page.keyboard.press("Shift+Space");
      await page
        .locator(".selection")
        .filter({ hasText: "10,000 selected" })
        .waitFor();
      await page.keyboard.press("End");
      await page.locator('[data-entry="9999"] .row-name:focus').waitFor();
      const offset = () => page.locator("main").evaluate((el) => el.scrollTop);
      const prev = await offset();
      await page.keyboard.press("Enter");
      await page.locator(".viewer-bar").waitFor();
      await page.keyboard.press("Escape");
      await page.locator('[data-entry="9999"] .row-name:focus').waitFor();
      assert.equal(await offset(), prev);
      assert.ok((await page.locator(".row-name").count()) < 100);
      await page.getByRole("button", { name: "Grid view" }).click();
      await page
        .locator("main")
        .evaluate((el) => (el.scrollTop = el.scrollHeight));
      const card = page.locator('[data-entry="9999"] .card');
      await card.waitFor();
      await card.press("Home");
      await page.locator('[data-entry="0"] .card:focus').waitFor();
      console.log(
        "Keyboard ranges, grid navigation and scroll restoration passed",
      );
    }
    await page.close();
  }
} finally {
  await browser.close();
}
