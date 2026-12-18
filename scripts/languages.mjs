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
    await a.focus();
    await page.keyboard.press("Control+Space");
    await root
      .locator(".selection")
      .filter({ hasText: "تم تحديد عنصر واحد" })
      .waitFor();
    await a.click({ button: "right" });
    await root.locator("dialog[data-pointer]").waitFor();
    await page.keyboard.press("Escape");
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
