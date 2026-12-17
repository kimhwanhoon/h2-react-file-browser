import { build } from "esbuild";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const catalogs = {};
for (const file of readdirSync("locales").filter((name) =>
  name.endsWith(".json"),
)) {
  const code = file.slice(0, -5);
  Intl.getCanonicalLocales(code);
  const messages = JSON.parse(readFileSync("locales/" + file, "utf8"));
  if (!messages.languageName) throw new Error(file + " needs a languageName");
  catalogs[code] = messages;
}
const result = await build({
  entryPoints: ["app.jsx"],
  bundle: true,
  jsx: "automatic",
  write: false,
  minify: true,
  define: {
    FOLIO_CATALOGS: JSON.stringify(catalogs),
    "process.env.NODE_ENV": '"production"',
  },
  loader: { ".jpg": "dataurl", ".woff2": "dataurl" },
  outdir: "dist",
});
const get = (extension) =>
  result.outputFiles.find((file) => file.path.endsWith(extension)).text;
const licenses =
  readFileSync("notices.txt", "utf8") +
  readFileSync("assets/Geist-LICENSE.txt", "utf8");
writeFileSync(
  process.argv[2] || "Folio.html",
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Folio · File manager</title><style>${get(".css")}</style><body><div id="root"></div><script>${get(".js").replaceAll("</script", "<\\/script")}</script><!--${licenses.replaceAll("--", "—")}--></body></html>`,
);
