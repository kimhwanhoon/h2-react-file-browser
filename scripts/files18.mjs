import assert from "node:assert/strict";
import { scenario } from "./scenario.mjs";
const only = process.argv[2];

if (!only || only === "intake")
  await scenario(
    "folder chooser and drop preserve accepted paths in a host proposal",
    `window.proposals=[]; window.rejected=[];
function Host() {
 const [data,set]=useState(files);
 return <FileBrowser files={data} height={670}
   uploadOptions={{allowFolders:true,preserveStructure:true,accept:[".txt"],maxFiles:2}}
   onUploadRejected={rows=>window.rejected.push(rows.map(r=>r.reason))}
   onFileAction={a=>{if(a.type==="import"){window.proposals.push(a.uploads.map(x=>[x.file.name,x.relativePath,x.entryId]));set(a.nextFiles)}}}/>;
}root.render(<Host/>);`,
    async (page, root, button) => {
      await root.locator("input[webkitdirectory]").evaluate((input) => {
        const batch = new DataTransfer();
        for (const [name, path] of [
          ["safe.txt", "Photos/drafts/safe.txt"],
          ["bad.txt", "Photos/../bad.txt"],
          ["ok.txt", "Photos/drafts/ok.txt"],
          ["extra.txt", "Photos/extra.txt"],
        ]) {
          const file = new File(["sample"], name);
          Object.defineProperty(file, "webkitRelativePath", { value: path });
          batch.items.add(file);
        }
        input.files = batch.files;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      });
      const first = await page.evaluate(() => window.proposals[0]);
      assert.deepEqual(
        first.map(([name, path]) => [name, path]),
        [
          ["safe.txt", "Photos (2)/drafts/safe.txt"],
          ["ok.txt", "Photos (2)/drafts/ok.txt"],
        ],
      );
      assert.deepEqual(await page.evaluate(() => window.rejected), [
        ["folder", "count"],
      ]);
      await root.evaluate((node) => {
        const file = new File(["data"], "Drop.txt");
        const leaf = { isFile: true, name: file.name, file: (ok) => ok(file) };
        const directory = (name, child) => ({
          isDirectory: true,
          name,
          createReader() {
            let read = false;
            return {
              readEntries: (ok) => {
                ok(read ? [] : [child]);
                read = true;
              },
            };
          },
        });
        const entry = directory("Dropped", directory("Inner", leaf));
        const event = new Event("drop", { bubbles: true, cancelable: true });
        Object.defineProperty(event, "dataTransfer", {
          value: {
            items: [
              {
                kind: "file",
                webkitGetAsEntry: () => entry,
                getAsFile: () => null,
              },
            ],
            files: [],
          },
        });
        node.dispatchEvent(event);
      });
      await page.waitForFunction(() => window.proposals.length === 2);
      assert.equal(
        await page.evaluate(() => window.proposals[1][0][1]),
        "Dropped/Inner/Drop.txt",
      );
      await root
        .locator("main")
        .getByRole("button", { name: /^Dropped/ })
        .click();
      await root
        .locator("main")
        .getByRole("button", { name: /^Inner/ })
        .click();
      await root.locator("main").getByText("Drop.txt").waitFor();
    },
  );
