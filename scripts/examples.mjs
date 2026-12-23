import { browsers } from "./browser.mjs";
import { build } from "esbuild";
import assert from "node:assert/strict";
import { resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";

const reader = await build({
  stdin: {
    resolveDir: resolve("apps/playground"),
    contents:
      'import {virtual} from "@guidepup/virtual-screen-reader"; window.reader=virtual',
  },
  bundle: true,
  write: false,
});
const browser = await browsers.chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 940 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err.message);
  });
  page.setDefaultTimeout(5000);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const local = resolve("dist/storybook");
  await page.route(/^https?:/, (route) => {
    const url = new URL(route.request().url());
    const path = resolve(local, "." + url.pathname);
    if (url.origin !== "http://h2fb.test" || !path.startsWith(local + sep)) {
      errors.push(url.origin);
      return route.abort();
    }
    return route.fulfill({ path });
  });
  await page.goto(pathToFileURL(resolve("dist/H2-Examples.html")).href);
  await button("Configure").press("Enter");
  await page.locator(".feature-lab .card").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "dist/configure.png" });
  const brand = page.getByRole("combobox", { name: "Branding", exact: true });
  await brand.selectOption("studioBrand");
  await page.locator(".brand-logo svg").waitFor();
  assert.equal(
    await page.locator(".product-name").textContent(),
    "Studio Drive",
  );
  await brand.selectOption("custom");
  await page.locator(".custom-brand").waitFor();
  await brand.selectOption("standard");
  await page.addScriptTag({ content: reader.outputFiles[0].text });
  const read = () =>
    page.evaluate(async () => {
      const r = window.reader;
      await r.start({ container: document.querySelector(".lab-controls") });
      const result = [];
      for (let i = 0; i < 30; i++) {
        const phrase = await r.lastSpokenPhrase();
        if (phrase === "end of document" || phrase === result[0]) break;
        result.push(phrase);
        await r.next();
      }
      await r.stop();
      return result
        .filter((x) => /^(switch|combobox|heading)/.test(x))
        .join(" | ");
    });
  const english = await read();
  console.log(english);
  assert.match(english, /switch, Trash and restore, checked/);
  await page.getByRole("switch", { name: "Trash and restore" }).press("Space");
  assert.equal(await button("Trash").count(), 0);
  await page
    .getByRole("combobox", { name: "Access", exact: true })
    .selectOption("read");
  await page.locator(".card").first().press("Control+Space");
  await page.keyboard.press("Delete");
  assert.equal(await page.locator(".card").count(), 9);
  await page.locator(".card").first().press("Enter");
  await page.locator(".viewer-bar").waitFor();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await page.locator(".card:focus").waitFor();
  assert.equal(
    await page.locator(".card:focus strong").innerText(),
    "Highlands.jpg",
  );
  await page.getByLabel("Compact panel").check();
  assert.equal((await page.locator(".h2fb").boundingBox()).height, 420);
  await page
    .getByRole("combobox", { name: "Collection", exact: true })
    .selectOption("photos");
  assert.equal(await page.locator(".selection,.folders").count(), 0);
  await page
    .getByRole("combobox", { name: "Access", exact: true })
    .selectOption("off");
  await page.locator(".h2fb[inert]").waitFor();
  await button("한국어").tap();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("switch", { name: "태그" }).tap();
  assert.equal(await page.getByRole("switch", { checked: false }).count(), 2);
  const korean = await read();
  console.log(korean);
  assert.match(korean, /switch, 태그, not checked/);
  assert.match(korean, /switch, 휴지통과 복원, not checked/);
  await page
    .getByRole("combobox", { name: "사용 모드", exact: true })
    .selectOption("edit");
  await page.screenshot({ path: "dist/configure-mobile.png" });
  await page.locator(".card").first().tap();
  await page.locator(".viewer-bar").waitFor();
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.setViewportSize({ width: 1300, height: 880 });
  await button("개인 설정").click();
  await button("미니멀").click();
  await button("오른쪽에서 왼쪽").click();
  await page.locator('.personalize-panel .h2fb[dir="rtl"]').waitFor();
  await button("필터").click();
  await page
    .getByRole("dialog")
    .locator("select")
    .first()
    .selectOption("image");
  await page.keyboard.press("Escape");
  await button("고급 기능").click();
  await page.locator("article .card").first().click({ button: "right" });
  await button("버전 기록").click();
  await page
    .getByText("Color correction")
    .or(page.getByText("색상 보정"))
    .first()
    .waitFor();
  await page.keyboard.press("Escape");
  await button("페이지").click();
  await page.locator(".sort select").selectOption("name");
  await button("다음 페이지").click();
  await page.getByText("2페이지", { exact: true }).waitFor();
  await button("언어").click();
  const localized = page.locator(".language-panel .h2fb");
  await localized.locator(".language select").selectOption("ar");
  await localized
    .locator("main h1")
    .filter({ hasText: "كل الملفات" })
    .waitFor();
  assert.equal(await localized.getAttribute("dir"), "rtl");
  await button("الإعدادات").click();
  await page.getByLabel("رمز اللون السداسي").fill("#098574");
  await page.keyboard.press("Escape");
  await button("LTR").click();
  assert.equal(await localized.getAttribute("dir"), "ltr");
  await button("탐색").click();
  const experience = page.locator(".experience-panel .h2fb");
  await experience
    .locator(".file-details")
    .getByText("Highlands.jpg")
    .waitFor();
  await button("모션").click();
  assert.equal(await experience.getAttribute("data-motion"), "reduced");
  await button("로딩 표시").click();
  await experience.locator('.loading-skeleton[data-layout="grid"]').waitFor();
  await page.getByLabel("보기 프리셋").selectOption("workspace");
  await experience.locator('.loading-skeleton[data-layout="list"]').waitFor();
  await button("로딩 표시").click();
  await experience.locator(".row-name").first().waitFor();
  await button("파일 작업").click();
  const workflow = page.locator(".workflow-panel .h2fb");
  await button("선택 목록").click();
  await workflow
    .getByRole("dialog", { name: "선택 목록" })
    .getByText("2개 선택")
    .waitFor();
  await page.keyboard.press("Escape");
  await button("폴더 10,000개").click();
  await workflow.locator(".windowed-branch .branch-name").first().waitFor();
  await button("개발자").click();
  const developer = page.locator(".developer-panel");
  await developer
    .getByRole("textbox", { name: "사용자 검색" })
    .fill("Highlands");
  await developer
    .locator(".developer-custom")
    .getByRole("button", { name: "Highlands.jpg", exact: true })
    .click();
  await developer.getByRole("button", { name: "미리보기 닫기" }).waitFor();
  await button("선택 보기").click();
  await developer
    .locator(".developer-feedback")
    .getByText("Highlands.jpg")
    .waitFor();
  const stories = Object.keys(
    JSON.parse(readFileSync(resolve(local, "index.json"))).entries,
  );
  assert.equal(stories.length, 6);
  for (const id of stories) {
    await page.goto("http://h2fb.test/iframe.html?viewMode=story&id=" + id);
    await page.locator(".h2fb").waitFor();
    await page.locator(".card,.row-name,.branch-name").first().waitFor();
    console.log(id);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
