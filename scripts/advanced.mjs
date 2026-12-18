import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";
await scenario(
  "atomic rename and permissions",
  `root.render(<><FileBrowser bulkRename initialFiles={files} height={550}/><FileBrowser bulkRename files={files} selectedIds={["a","b"]} getPermissions={item=>({rename:item.id!=="a"})}/></>)`,
  async (page, root, button) => {
    await root.locator(".card").first().focus();
    await page.keyboard.press("Control+a");
    await button("Rename multiple items").click();
    const dialog = root.locator("dialog");
    await dialog.getByLabel("Prefix").fill("Raw-");
    await dialog.getByLabel("Start numbering at").fill("4");
    assert.match(await dialog.innerText(), /Raw-Alpha\d.txt/);
    await dialog.locator(".primary").click();
    await root.getByText(/^Raw-Alpha/).waitFor();
    await root.focus();
    await page.keyboard.press("Control+z");
    await root.getByText("Alpha.txt").waitFor();
    const second = page.locator(".h2fb").last();
    await second.getByRole("button", { name: "Rename multiple items" }).click();
    await second.getByLabel("Prefix").fill("Test");
    assert(await second.locator("dialog .primary").isDisabled());
    assert.match(
      await second.locator("dialog").innerText(),
      /permission required/,
    );
  },
);
