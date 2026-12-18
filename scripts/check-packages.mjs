import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  cpSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  rmSync,
  realpathSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";

const temp = mkdtempSync(join(tmpdir(), "folio-consumer-"));
const stage = join(temp, "stage"),
  app = join(temp, "app");
const packs = resolve("dist/packages");
const manifest = (path) =>
  JSON.parse(readFileSync(join(path, "package.json"), "utf8"));
const writeJSON = (path, object) =>
  writeFileSync(path, JSON.stringify(object, null, 2));
const tsc = resolve("node_modules/typescript/bin/tsc");
const names = ["core", "locales", "react"];
const packages = names.map((name) => manifest("packages/" + name));
const versions = Object.fromEntries(packages.map((p) => [p.name, p.version]));
const external = ["react", "react/*"];
const run = (cmd, args, cwd) =>
  execFileSync(cmd, args, { cwd, stdio: "inherit" });
try {
  mkdirSync(app);
  writeJSON(join(temp, "package.json"), {
    private: true,
    packageManager: manifest(".").packageManager,
  });
  mkdirSync(packs, { recursive: true });
  writeJSON(join(temp, "tsconfig.json"), {
    extends: resolve("tsconfig.json"),
    compilerOptions: {
      noEmit: false,
      emitDeclarationOnly: true,
      declaration: true,
      rootDir: resolve("packages"),
      outDir: stage,
    },
    include: [resolve("packages/**/*.ts"), resolve("packages/**/*.tsx")],
  });
  run(process.execPath, [tsc, "-p", temp], temp);
  const tarballs = {};
  for (const [i, name] of names.entries()) {
    const pkg = packages[i];
    const dir = join(stage, name);
    const source = "packages/" + name;
    await build({
      entryPoints: [source + "/index.ts"],
      bundle: true,
      format: "esm",
      target: "es2022",
      jsx: "automatic",
      external: [...external, ...Object.keys(pkg.dependencies ?? {})],
      outfile: join(dir, "index.js"),
    });
    // Resolve declaration imports against packaged types with no workspace sources.
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".d.ts"))) {
      const path = join(dir, file);
      writeFileSync(
        path,
        readFileSync(path, "utf8").replace(
          /"(\.\/[\w-]+)(?:\.ts)?"/g,
          '"$1.js"',
        ),
      );
    }
    if (name === "locales")
      cpSync(source + "/messages", join(dir, "messages"), { recursive: true });
    if (name === "react") {
      cpSync(source + "/style.css", join(dir, "style.css"));
      cpSync(source + "/assets", join(dir, "assets"), { recursive: true });
    }
    cpSync("notices.txt", join(dir, "notices.txt"));
    cpSync("LICENSE", join(dir, "LICENSE"));
    cpSync(source + "/README.md", join(dir, "README.md"));
    // Only the compiled distribution is publishable. Workspace sources stay private.
    delete pkg.private;
    delete pkg.devDependencies;
    pkg.publishConfig = {
      access: "public",
      registry: "https://registry.npmjs.org/",
    };
    pkg.types = "./index.d.ts";
    pkg.main = "./index.js";
    for (const key in pkg.dependencies)
      if (pkg.dependencies[key] === "workspace:*")
        pkg.dependencies[key] = versions[key];
    pkg.exports["."] = { types: "./index.d.ts", import: "./index.js" };
    writeJSON(join(dir, "package.json"), pkg);
    const file = join(
      packs,
      pkg.name.slice(1).replace("/", "-") + "-" + pkg.version + ".tgz",
    );
    run("pnpm", ["pack", "--pack-destination", packs, "--silent"], dir);
    const contents = execFileSync("tar", ["-tzf", file], { encoding: "utf8" })
      .trim()
      .split("\n");
    for (const required of [
      "package.json",
      "LICENSE",
      "README.md",
      "notices.txt",
      "index.js",
      "index.d.ts",
    ]) {
      assert(contents.includes("package/" + required), required);
    }
    const packed = JSON.parse(
      execFileSync("tar", ["-xOf", file, "package/package.json"], {
        encoding: "utf8",
      }),
    );
    assert.equal(packed.license, "MIT");
    assert.equal(packed.publishConfig.access, "public");
    assert(!packed.private && !JSON.stringify(packed).includes("workspace:"));
    assert.deepEqual(
      execFileSync("tar", ["-xOf", file, "package/LICENSE"]),
      readFileSync("LICENSE"),
    );
    assert(
      contents.every((path) =>
        /^package\/(?:[\w-]+\.d\.ts|LICENSE|README\.md|notices\.txt|package\.json|index\.js|style\.css|messages\/[\w-]+\.json|assets\/(?:geist-\d+\.woff2|Geist-LICENSE\.txt))$/.test(
          path,
        ),
      ),
      "Unexpected distribution files",
    );
    tarballs[pkg.name] = "file:" + file;
  }
  const host = manifest("apps/playground").dependencies;
  const types = manifest(".").devDependencies;
  writeJSON(join(app, "package.json"), {
    name: "folio-pack-test",
    private: true,
    type: "module",
    dependencies: {
      ...tarballs,
      react: host.react,
      "react-dom": host["react-dom"],
      "@types/react": types["@types/react"],
      "@types/react-dom": types["@types/react-dom"],
    },
    pnpm: { overrides: tarballs },
  });
  run(
    "pnpm",
    [
      "install",
      process.env.CI ? "--prefer-offline" : "--offline",
      "--ignore-scripts",
      "--reporter=append-only",
    ],
    app,
  );
  const entry = join(app, "index.tsx");
  const hostRequire = createRequire(entry);
  const folioRequire = createRequire(
    realpathSync(join(app, "node_modules/@folio/react/index.js")),
  );
  const runtime = realpathSync(hostRequire.resolve("react"));
  for (const from of [
    folioRequire,
    createRequire(hostRequire.resolve("react-dom")),
    createRequire(folioRequire.resolve("lucide-react")),
  ]) {
    assert.equal(realpathSync(from.resolve("react")), runtime);
  }
  writeFileSync(
    entry,
    `
 import {renderToStaticMarkup} from "react-dom/server";
 import {FileManager,type FileManagerProps,type FileAction} from "@folio/react";
 import {type Entry,visibleEntries} from "@folio/core";
 import {createI18n} from "@folio/locales";
 const files: Entry[]=[{id:"sample",parent:"root",name:"Sample.txt",date:1}];
 const props: FileManagerProps={files:visibleEntries(files,{place:"root",query:"",sort:"name",language:"en"}),
   onFileAction:(action:FileAction)=>action.nextFiles,locale:createI18n("en").language};
 // @ts-expect-error Invalid props must be caught by the published declaration shape.
 const invalid: FileManagerProps = {readOnly: "yes"};
 console.log(renderToStaticMarkup(<FileManager {...props} readOnly />));
 `,
  );
  run(
    process.execPath,
    [
      tsc,
      "--noEmit",
      "--strict",
      "--target",
      "es2022",
      "--module",
      "esnext",
      "--moduleResolution",
      "bundler",
      "--jsx",
      "react-jsx",
      "--resolveJsonModule",
      entry,
    ],
    app,
  );
  const output = join(app, "consumer.cjs");
  const { metafile } = await build({
    entryPoints: [entry],
    bundle: true,
    jsx: "automatic",
    platform: "node",
    format: "cjs",
    define: { "process.env.NODE_ENV": '"production"' },
    metafile: true,
    outfile: output,
  });
  assert.equal(
    Object.keys(metafile.inputs).filter((f) =>
      f.endsWith("/node_modules/react/index.js"),
    ).length,
    1,
  );
  const html = execFileSync(process.execPath, [output], {
    cwd: app,
    encoding: "utf8",
  });
  assert.match(html, /Sample\.txt/);
  assert.match(html, /Read only/);
  console.log(
    "Packed consumer passed strict types, shared React and rendering",
  );
  console.log("| Entry | Minified bytes | Gzip bytes |");
  console.log("| --- | ---: | ---: |");
  for (const pkg of [...Object.keys(tarballs), "@folio/react/style.css"]) {
    const css = pkg.endsWith(".css");
    const { outputFiles } = await build({
      stdin: {
        resolveDir: app,
        contents: css
          ? '@import "' + pkg + '";'
          : 'export * from "' + pkg + '";',
        loader: css ? "css" : "js",
      },
      write: false,
      external,
      bundle: true,
      minify: true,
      format: "esm",
      target: "es2022",
      loader: { ".woff2": "dataurl" },
    });
    const data = outputFiles[0].contents;
    assert.ok(data.length);
    if (css)
      assert.equal(
        (outputFiles[0].text.match(/data:font\/woff2/g) ?? []).length,
        4,
      );
    console.log(
      "|",
      pkg,
      "|",
      data.length,
      "|",
      gzipSync(data, { level: 9 }).length,
      "|",
    );
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
