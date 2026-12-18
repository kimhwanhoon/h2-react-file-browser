import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";
await scenario(
  "opt-in languages and compact layouts",
  `import de from "h2-react-file-browser/locales/de";
import es from "h2-react-file-browser/locales/es";
import fr from "h2-react-file-browser/locales/fr";
import ja from "h2-react-file-browser/locales/ja";
import zh from "h2-react-file-browser/locales/zh-CN";
root.render(<div style={{width:360}}><FileBrowser initialFiles={files} compact settings={{}} filters translations={{de,es,fr,ja,"zh-CN":zh}}/></div>);`,
  async (page, root, button) => {
    const menu = root.locator(".language select");
    assert.equal(await root.getAttribute("lang"), "en");
    for (const [code, title] of Object.entries({
      ja: "すべてのファイル",
      "zh-CN": "所有文件",
      es: "Todos los archivos",
      fr: "Tous les fichiers",
      de: "Alle Dateien",
    })) {
      await menu.selectOption(code);
      await root.locator("main h1").filter({ hasText: title }).waitFor();
      assert.equal(await root.getAttribute("lang"), code);
      const widths = await root.evaluate((el) =>
        [el, el.querySelector("header"), el.querySelector("main")]
          .filter(Boolean)
          .map((n) => n.scrollWidth - n.clientWidth),
      );
      assert(
        widths.every((n) => n <= 1),
        code + " " + widths,
      );
    }
    await button("Einstellungen").click();
    await root.getByText("Bewegung reduzieren").first().waitFor();
    await page.keyboard.press("Escape");
  },
);
await scenario(
  "Arabic selection, menu, traversal and direction changes",
  `import ar from "h2-react-file-browser/locales/ar";
files[1].name="تقرير Q3 2026.pdf";files[2].name="Cover واجهة.png";
root.render(<><FileBrowser initialFiles={files} translations={{ar}} direction="auto" height={530} itemMenu={{placement:"pointer"}}/><div style={{width:355}}><FileBrowser compact direction="auto" initialFiles={files} translations={{ar}}/><FileBrowser locale="ar" translations={{ar}}/><FileBrowser locale="en" direction="rtl"/></div></>);`,
  async (page, root, button) => {
    const menu = root.locator(".language select"),
      a = root.locator('[data-entry="a"] .card'),
      b = root.locator('[data-entry="b"] .card');
    await menu.selectOption("ar");
    assert.equal(await root.getAttribute("dir"), "rtl");
    assert.equal(await root.locator("main h1").textContent(), "كل الملفات");
    for (const [el, dir] of [
      [a, "rtl"],
      [b, "ltr"],
    ])
      assert.equal(
        await el.locator("bdi").evaluate((n) => getComputedStyle(n).direction),
        dir,
      );
    assert.equal(
      await a.locator('.bidi-name [dir="ltr"]').textContent(),
      ".pdf",
    );
    assert.equal(
      await a.locator(".bidi-name").textContent(),
      "تقرير Q3 2026.pdf",
    );
    await a.focus();
    await page.keyboard.press("Control+Space");
    await root
      .locator(".selection")
      .filter({ hasText: "تم تحديد عنصر واحد" })
      .waitFor();
    await a.click({ button: "right" });
    await root.locator("dialog[data-pointer]").waitFor();
    await page.keyboard.press("Escape");
    assert.equal(
      await a.locator('.bidi-name [dir="ltr"]').textContent(),
      ".pdf",
    );
    assert.equal(
      await a.locator(".bidi-name").textContent(),
      "تقرير Q3 2026.pdf",
    );
    await a.focus();
    await page.keyboard.press("Space");
    await root.locator("dialog").waitFor();
    await page.keyboard.press("ArrowLeft");
    await root.getByRole("dialog", { name: "Cover واجهة.png" }).waitFor();
    await page.keyboard.press("Escape");
    await menu.selectOption("en");
    assert.equal(await root.getAttribute("dir"), "ltr");
    await root.getByText("تقرير Q3 2026.pdf").first().waitFor();
    const panels = page.locator(".h2fb"),
      small = panels.nth(1);
    for (const [code, dir, label] of [
      ["ar", "rtl", "فتح القائمة"],
      ["en", "ltr", "Open menu"],
    ]) {
      await small.locator(".language select").selectOption(code);
      assert.equal(await small.getAttribute("dir"), dir);
      await small.getByRole("button", { name: label }).click();
      await small.locator("aside.shown").waitFor();
      await page.keyboard.press("Escape");
    }
    assert.equal(await panels.nth(2).getAttribute("dir"), "ltr");
    assert.equal(await panels.nth(3).getAttribute("dir"), "rtl");
  },
);
await scenario(
  "theme choices persist, reset and stay isolated",
  `const db=window.db={};const storage={getItem:k=>db[k],setItem:(k,v)=>db[k]=v,removeItem:k=>delete db[k]};
function Demo(){
const [key,set]=useState(0);window.reload=()=>set(n=>n+1);
return <><FileBrowser key={key} initialFiles={files} defaultAppearance={{reduceMotion:true}} height={480} settings={{themeEditor:true}} preferences={{key:"one",storage}}/><FileBrowser initialFiles={files} defaultAppearance={{reduceMotion:true}} height={380} settings={{}}/></>}
root.render(<Demo/>);`,
  async (page, root, button) => {
    const main = root.locator("main .primary").first(),
      second = page.locator(".h2fb").last();
    const background = (el) =>
      el.evaluate((n) => getComputedStyle(n).backgroundColor);
    const original = await background(main);
    await button("Settings").click();
    const dialog = root.locator("dialog");
    await dialog.getByLabel("Preset").selectOption("soft");
    const input = dialog.getByLabel("Hex color");
    await input.fill("#z");
    await dialog.getByRole("alert").waitFor();
    await input.fill("#fef000");
    assert.equal(await background(main), "rgb(254, 240, 0)");
    assert.equal(
      await background(second.locator("main .primary").first()),
      original,
    );
    assert.equal(await dialog.locator(".tone-preview").count(), 2);
    await page.waitForFunction(
      () => JSON.parse(window.db.one).style?.primaryColor === "#fef000",
    );
    const old = await root.elementHandle();
    await page.evaluate(() => window.reload());
    await page.waitForFunction((n) => !n.isConnected, old);
    assert.equal(await background(main), "rgb(254, 240, 0)");
    await button("Settings").click();
    assert.equal(await dialog.getByLabel("Preset").inputValue(), "soft");
    await button("Reset colors").click();
    assert.equal(await background(main), original);
    await input.fill("#225522");
    await button("Reset preferences").click();
    assert.equal(await background(main), original);
    assert.equal(await page.evaluate(() => window.db.one), undefined);
    await page.keyboard.press("Escape");
    await second.getByRole("button", { name: "Settings" }).click();
    assert.equal(await second.locator(".theme-editor").count(), 0);
  },
);
await scenario(
  "controlled themes, locked options and CSS precedence",
  `window.changes=[];
root.render(<FileBrowser initialFiles={files} settings={{themeEditor:{value:{preset:"minimal",primaryColor:"#123456"},onChange:c=>window.changes.push(c),preset:"locked"}}}/>);`,
  async (page, root, button) => {
    await button("Settings").click();
    const dialog = root.locator("dialog");
    assert(await dialog.getByLabel("Preset").isDisabled());
    await dialog.getByLabel("Hex color").fill("#ffffff");
    assert.equal(await dialog.getByLabel("Hex color").inputValue(), "#123456");
    await button("Reset colors").click();
    assert.deepEqual(await page.evaluate(() => window.changes), [
      { preset: "minimal", primaryColor: "#ffffff" },
      { preset: "minimal" },
    ]);
    await root.evaluate((n) => n.style.setProperty("--h2fb-accent", "#234567"));
    await page.waitForFunction(
      () =>
        getComputedStyle(document.querySelector(".h2fb main .primary"))
          .backgroundColor === "rgb(35, 69, 103)",
    );
  },
);
await scenario(
  "contrast for custom colors and locked controls",
  `root.render(<>{["light","dark"].flatMap(theme=>["#ffffff","#000000","#ffff00","#75828a","#008866"].map(color=><FileBrowser key={theme+color} height={470} initialFiles={files} settings={{themeEditor:{value:{primaryColor:color},preset:false}}} defaultAppearance={{theme,reduceMotion:true}}/>))}</>)`,
  async (page, root, button) => {
    const checks = await page.locator(".h2fb").evaluateAll((roots) => {
      function luminance(c) {
        const [r, g, b] = c
          .match(/\d+/g)
          .map(Number)
          .map((v) => v / 255)
          .map((v) =>
            v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
          );
        return r * 0.2126 + g * 0.7152 + b * 0.0722;
      }
      function ratio(a, b) {
        const x = luminance(a) + 0.05,
          y = luminance(b) + 0.05;
        return Math.max(x, y) / Math.min(x, y);
      }
      return roots.map((n) => {
        const upload = n.querySelector("main .primary");
        upload.focus();
        const p = getComputedStyle(upload),
          s = getComputedStyle(n.querySelector("aside button.active"));
        return [
          ratio(p.color, p.backgroundColor),
          ratio(s.color, s.backgroundColor),
          ratio(p.outlineColor, getComputedStyle(n).backgroundColor),
          p.outlineStyle,
        ];
      });
    });
    assert.equal(checks.length, 10);
    for (const [primary, selected, focus, outline] of checks) {
      assert(
        primary >= 4.5 && selected >= 4.5 && focus >= 3,
        JSON.stringify(checks),
      );
      assert.notEqual(outline, "none");
    }
    await button("Settings").click();
    assert.equal(await root.getByLabel("Preset").count(), 0);
    assert(await root.getByLabel("Hex color").isDisabled());
  },
);
