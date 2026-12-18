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
