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

await scenario(
  "embedded dialogs validate and apply only their own inputs",
  `window.saves=[];window.invites=[];
root.render(<form id="article" onSubmit={e=>{e.preventDefault();window.saves.push(Object.fromEntries(new FormData(e.currentTarget)))}}>
<label>Article title<input name="title" defaultValue="Draft" required/></label>
<FileBrowser initialFiles={files} height={520} filters bulkRename
sharing={()=>({roles:[{id:"viewer",label:"Viewer"}],members:[],onChange:i=>window.invites.push(i) && undefined})}/>
<button type="submit">Save article</button></form>);`,
  async (page, browser, button) => {
    const dialog = browser.locator("dialog");
    const saves = () => page.evaluate(() => window.saves);
    await button("New folder").click();
    assert.equal(await page.locator("form").count(), 1);
    const name = browser.locator("[name=filename]");
    assert.equal(await name.evaluate((input) => input.form), null);
    await name.fill("");
    await name.press("Enter");
    await name.waitFor();
    assert.equal(
      await page.locator("#article").evaluate((form) => form.checkValidity()),
      true,
    );
    await name.fill("Brand assets");
    await name.press("Enter");
    await name.waitFor({ state: "hidden" });
    await browser
      .locator("main")
      .getByText("Brand assets", { exact: true })
      .waitFor();

    const alpha = browser.locator('[data-entry="a"] .card');
    await alpha.click({ button: "right" });
    await button("Rename").click();
    await name.fill("Article.txt");
    await name.press("Enter");
    await name.waitFor({ state: "hidden" });
    await alpha.getByText("Article.txt").waitFor();

    await alpha.focus();
    await page.keyboard.press("Control+a");
    await button("Rename multiple items").click();
    const prefix = dialog.getByLabel("Prefix");
    await prefix.fill("D-");
    await prefix.press("Enter");
    await dialog.waitFor({ state: "hidden" });

    await button("Filters").click();
    const min = dialog.getByLabel("Min bytes");
    await min.fill("-1");
    await button("Apply filters").click();
    await dialog.waitFor();
    await min.fill("1");
    await min.press("Enter");
    await dialog.waitFor({ state: "hidden" });
    await alpha.getByText("D-Article.txt").waitFor();

    await alpha.click({ button: "right" });
    await button("Manage access").click();
    const email = dialog.getByLabel("Email address");
    await email.fill("invalid");
    await button("Invite").click();
    assert.deepEqual(await page.evaluate(() => window.invites), []);
    await email.fill("editor@example.com");
    await email.press("Enter");
    assert.deepEqual(await page.evaluate(() => window.invites), [
      { type: "invite", email: "editor@example.com", role: "viewer" },
    ]);
    await page.keyboard.press("Escape");
    assert.deepEqual(await saves(), []);
    await page.getByRole("button", { name: "Save article" }).click();
    assert.deepEqual(await saves(), [{ title: "Draft" }]);
  },
);
