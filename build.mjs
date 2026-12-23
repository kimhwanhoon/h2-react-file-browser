import { build } from "esbuild";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { catalogs as builtIn } from "./packages/locales/index.ts";

function extraCatalogs() {
  const catalogs = {};
  const directory = "packages/locales/messages";
  for (const file of readdirSync(directory)) {
    const code = file.slice(0, -5);
    if (!file.endsWith(".json") || Object.hasOwn(builtIn, code)) continue;
    Intl.getCanonicalLocales(code);
    const messages = JSON.parse(readFileSync(directory + "/" + file, "utf8"));
    if (!messages.languageName) throw new Error(file + " needs a languageName");
    catalogs[code] = messages;
  }
  return catalogs;
}

async function render(development, examples = false) {
  const result = await build({
    entryPoints: [
      examples ? "apps/playground/examples.tsx" : "apps/playground/main.tsx",
    ],
    bundle: true,
    jsx: "automatic",
    write: false,
    minify: !development,
    target: ["chrome110", "firefox115", "safari16"],
    define: {
      EXTRA_CATALOGS: JSON.stringify(extraCatalogs()),
      "process.env.NODE_ENV": JSON.stringify(
        development ? "development" : "production",
      ),
    },
    loader: { ".jpg": "dataurl", ".woff2": "dataurl", ".svg":"dataurl" },
    outdir: "dist",
  });
  const get = (extension) =>
    result.outputFiles.find((file) => file.path.endsWith(extension)).text;
  const icon = readFileSync("packages/react/assets/h2.svg").toString("base64");
  const licenses =
    readFileSync("LICENSE", "utf8") + "\n" +
    readFileSync("notices.txt", "utf8") +
    "\n" +
    readFileSync("packages/react/assets/Geist-LICENSE.txt", "utf8");
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:image/svg+xml;base64,${icon}"><title>H2 React File Browser</title><style>body{margin:0}${get(".css")}</style><body><div id="root"></div><script>${get(".js").replace(/<\/script/gi, "<\\/script")}</script><!--${licenses.replaceAll("--", "—")}--></body></html>`;
}

if (process.argv[2] === "--dev") {
  createServer(async (req, res) => {
    if (req.url !== "/" && req.url !== "/examples") {
      res.writeHead(404).end();
      return;
    }
    try {
      const page = await render(true, req.url === "/examples");
      res
        .writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        })
        .end(page);
    } catch (error) {
      console.error(error);
      res.writeHead(500).end("Build failed. See the terminal.");
    }
  }).listen(4173, "127.0.0.1", () =>
    console.log("H2 React File Browser playground at http://127.0.0.1:4173"),
  );
} else {
  writeFileSync(process.argv[2] || "H2-React-File-Browser.html", await render(false));
  if (!process.argv[2]) {
    mkdirSync("dist", { recursive: true });
    writeFileSync("dist/H2-Examples.html", await render(false, true));
  }
}
