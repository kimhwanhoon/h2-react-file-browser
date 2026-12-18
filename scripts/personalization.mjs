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
await scenario(
  "presets",
  `import {themePresets} from "h2-react-file-browser";
root.render(<div style={{width:420}}>{Object.keys(themePresets).flatMap(name=>["light","dark"].map(theme=><FileBrowser key={name+theme} theme={name} defaultAppearance={{theme}} compact initialFiles={files}/>))}</div>);`,
  async (page, root, button) => {
    const checks = await page.locator(".h2fb").evaluateAll((roots) => {
      function light(rgb) {
        const [r, g, b] = rgb
          .match(/\d+/g)
          .slice(0, 3)
          .map((v) => +v / 255)
          .map((v) =>
            v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
          );
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }
      return roots.map((node) => {
        const el = node.querySelector(".primary");
        const css = getComputedStyle(el);
        const a = light(css.color),
          b = light(css.backgroundColor);
        return [
          (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
          el.getBoundingClientRect().right <=
            node.getBoundingClientRect().right,
        ];
      });
    });
    assert.equal(checks.length, 10);
    for (const [contrast, inside] of checks) {
      assert.ok(contrast >= 4.5);
      assert.ok(inside);
    }
    await root.locator(".primary").first().focus();
    assert.notEqual(
      await root
        .locator(".primary")
        .first()
        .evaluate((el) => getComputedStyle(el).outlineStyle),
      "none",
    );
  },
);
