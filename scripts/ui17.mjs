import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";
const cli = process.argv[2];
if (!cli || cli === "skeleton")
  await scenario(
    "skeleton follows the layout and respects host status content",
    `window.calls=0;
  function App() {
    const [status,set]=useState("loading");
    const [view,setView]=useState("list");
    window.setStatus=set; window.setLayout=setView;
    return <FileBrowser files={files} view={view} skeleton height={410}
      status={status} statusContent={{loading:"Fetching records"}} onRetry={()=>window.calls++}/>;
  }root.render(<App/>);`,
    async (page, root, button) => {
      await root.getByRole("status").getByText("Fetching records").waitFor();
      assert.equal(await root.getAttribute("aria-busy"), "true");
      const placeholder = root.locator(".loading-skeleton");
      assert.equal(await placeholder.getAttribute("aria-hidden"), "true");
      for (const view of ["list", "grid", "columns"]) {
        await page.evaluate((v) => window.setLayout(v), view);
        await root
          .locator(`.loading-skeleton[data-layout="${view}"]`)
          .waitFor();
      }
      await page.evaluate(() => window.setStatus("error"));
      await button("Try again").click();
      assert.equal(await page.evaluate(() => window.calls), 1);
      assert.equal(await placeholder.count(), 0);
      await page.evaluate(() => window.setStatus("ready"));
      await root.locator('[data-entry="a"]').waitFor();
      assert.equal(await root.getAttribute("aria-busy"), null);
    },
  );
