import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { browsers, fixture } from "./browser.mjs";
import { settled } from "./scenario.mjs";

const mount = await fixture(`
 const files=[{id:"file",parent:"root",name:"Notes.txt",date:1,body:"Test"}];
 root.render(<><FileBrowser initialFiles={files} compact/><FileBrowser initialFiles={files} compact/></>);
`);

const snapshot = (page) =>
  page.evaluate(() => [location.href, history.length, history.state]);

for (const engine of ["chromium", "firefox", "webkit"]) {
  const browser = await browsers[engine].launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(5000);
    await page.goto(pathToFileURL("H2-React-File-Browser.html").href);
    const first = page.locator(".card").first();
    const original = await first.locator("strong").innerText();
    const title = page.locator(".viewer-bar strong");
    const [url, count] = await snapshot(page);
    await first.click();
    await title.waitFor();
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(
      (name) =>
        document.querySelector(".viewer-bar strong")?.textContent !== name,
      original,
    );
    const next = await title.innerText();
    assert.deepEqual((await snapshot(page)).slice(0, 2), [url, count + 1]);
    await page.goBack();
    assert.equal(
      await page.locator(".card:focus strong").innerText(),
      original,
    );
    await page.goForward();
    await settled(page);
    assert.equal(await title.innerText(), next);
    for (const exit of ["button", "Escape", "Alt+ArrowLeft"]) {
      if (exit === "button")
        await page.locator(".viewer-bar button").first().click();
      else await page.keyboard.press(exit);
      await page.locator(".card:focus").waitFor();
      await page.waitForFunction(() => !history.state?.h2fbPreview);
      assert.equal(page.url(), url);
      await first.click();
      await settled(page);
      await title.waitFor();
      assert.equal((await snapshot(page))[1], count + 1);
    }
    await page.goBack();
    await page.locator(".card:focus").waitFor();
    // Returning from a nested preview must not consume the folder stack.
    await page.evaluate(() => history.replaceState({ key: "app", idx: 5 }, ""));
    await page
      .locator("aside")
      .getByText("Photo archive", { exact: true })
      .click();
    await first.click();
    await title.waitFor();
    await page.goBack();
    await page.locator(".card:focus").waitFor();
    assert.deepEqual((await snapshot(page))[2], { key: "app", idx: 5 });
    assert.equal(
      await page.locator("aside [aria-current]").innerText(),
      "Photo archive",
    );
    await page.keyboard.press("Alt+ArrowLeft");
    await page.locator(".card").nth(8).waitFor();
    assert.equal(
      await page.locator("aside [aria-current]").innerText(),
      "All files",
    );
    // Two embedded panels on a route with its own Back stack.
    await page.route("https://host.test/**", (route) =>
      route.fulfill({ contentType: "text/html", body: "<html></html>" }),
    );
    await page.goto("https://host.test/home");
    await page.evaluate(() => {
      history.replaceState({ key: "home", idx: 0 }, "");
      history.pushState(
        { key: "files", idx: 1, usr: { filter: "all" } },
        "",
        "/files?q=1#tab",
      );
    });
    const host = await snapshot(page);
    await mount(page);
    await first.click();
    await title.waitFor();
    assert.deepEqual(await snapshot(page), host);
    await page.goBack();
    assert.deepEqual((await snapshot(page))[2], { key: "home", idx: 0 });
    assert.equal(await title.count(), 1);
    await page.keyboard.press("Escape");
    await page.locator(".card:focus").waitFor();
    assert.equal(await page.locator(".h2fb-library").count(), 2);
    assert.deepEqual(errors, []);
    console.log(
      engine,
      "preview Back, Forward, close controls and host history passed",
    );
  } finally {
    await browser.close();
  }
}
