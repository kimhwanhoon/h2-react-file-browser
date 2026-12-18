import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";
await scenario(
  "scoped theme",
  `root.render(<><FileBrowser initialFiles={files} height={390} theme={{primaryColor:"#006649",borderRadius:3,fontFamily:"monospace",density:"compact",iconStyle:"bold"}}/><FileBrowser height={390} initialFiles={files} defaultAppearance={{theme:"dark"}} theme={{dark:{primaryColor:"#ffee77"}}}/></>);`,
  async (page, root, button) => {
    const look = (scope) =>
      scope
        .locator(".primary")
        .first()
        .evaluate((el) => {
          const s = getComputedStyle(el);
          return [s.backgroundColor, s.borderRadius, s.fontFamily];
        });
    assert.deepEqual(await look(root), ["rgb(0, 102, 73)", "3px", "monospace"]);
    assert.equal(
      (await look(page.locator(".h2fb").last()))[0],
      "rgb(255, 238, 119)",
    );
    await root.evaluate((node) =>
      node.style.setProperty("--h2fb-accent", "#334455"),
    );
    assert.equal((await look(root))[0], "rgb(51, 68, 85)");
  },
);
