import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";

await scenario(
  "file browser controls leave the surrounding form under host control",
  `window.attached=[]; window.saves=[];
root.render(<form id="article" onSubmit={e=>{e.preventDefault();window.saves.push(Object.fromEntries(new FormData(e.currentTarget)))}}
><label>Article title<input name="title" defaultValue="Draft"/></label>
<FileBrowser initialFiles={files} height={440}/>
<FileBrowser mode="picker" files={files} height={360} sidebar={false}
onConfirm={entries=>window.attached.push(...entries.map(e=>e.id))} onCancel={()=>window.cancelled=true}/>
<button type="submit">Save article</button></form>);`,
  async (page, browser) => {
    const picker = page.locator(".h2fb").nth(1);
    await browser.getByRole("textbox", { name: "Search files" }).fill("Beta");
    await browser.getByRole("textbox", { name: "Search files" }).press("Enter");
    await browser.getByRole("button", { name: "Clear search" }).click();
    await browser
      .locator(".tree-line")
      .getByRole("button", { name: "Photos" })
      .click();
    await browser.getByRole("heading", { name: "Photos" }).waitFor();
    await picker.locator('[data-entry="b"] .card').click();
    await picker.getByRole("button", { name: "Select", exact: true }).click();
    await picker.getByRole("button", { name: "Cancel", exact: true }).click();
    assert.deepEqual(await page.evaluate(() => window.attached), ["b"]);
    assert.equal(await page.evaluate(() => window.cancelled), true);
    assert.deepEqual(await page.evaluate(() => window.saves), []);
    await page.getByRole("button", { name: "Save article" }).click();
    assert.deepEqual(await page.evaluate(() => window.saves), [
      { title: "Draft" },
    ]);
  },
);
