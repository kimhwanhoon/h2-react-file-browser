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

const temp = mkdtempSync(join(tmpdir(), "h2fb-consumer-"));
const stage = join(temp, "stage"),
  app = join(temp, "app");
const packs = resolve("dist/packages");
const manifest = (path) =>
  JSON.parse(readFileSync(join(path, "package.json"), "utf8"));
const writeJSON = (path, object) =>
  writeFileSync(path, JSON.stringify(object, null, 2));
const tsc = resolve("node_modules/typescript/bin/tsc");
const pkg = manifest("packages/react");
assert.equal(pkg.name, "h2-react-file-browser");
const declarations = join(stage, "types");
const external = ["react", "react/*"];
const run = (cmd, args, cwd) =>
  execFileSync(cmd, args, { cwd, stdio: "inherit" });
try {
  mkdirSync(app);
  writeJSON(join(temp, "package.json"), {
    private: true,
  });
  mkdirSync(packs, { recursive: true });
  writeJSON(join(temp, "tsconfig.json"), {
    extends: resolve("tsconfig.json"),
    compilerOptions: {
      noEmit: false,
      emitDeclarationOnly: true,
      declaration: true,
      rootDir: resolve("packages"),
      outDir: declarations,
    },
    include: [resolve("packages/**/*.ts"), resolve("packages/**/*.tsx")],
  });
  run(process.execPath, [tsc, "-p", temp], temp);
  // Preserve relative declaration imports inside the single distribution.
  for (const name of ["core", "locales", "react"]) {
    const dir = join(declarations, name);
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".d.ts"))) {
      const path = join(dir, file);
      const source = readFileSync(path, "utf8")
        .replace(/"(\.\/[\w-]+)(?:\.ts)?"/g, '"$1.js"')
        .replace(/"@h2-internal\/(core|locales)"/g, '"../$1/index.js"');
      assert.doesNotMatch(source, /@h2-internal|lucide-react|["']workspace:/);
      writeFileSync(path, source);
    }
  }
  // NodeNext rejects a JSON import without attributes, so list the keys instead.
  const localeTypes = join(declarations, "locales/index.d.ts");
  const keys = Object.keys(
    JSON.parse(readFileSync("packages/locales/messages/en.json", "utf8")),
  );
  const inlined = readFileSync(localeTypes, "utf8")
    .replace(/^import en from .*\n/m, "")
    .replace(
      "keyof typeof en;",
      keys.map((key) => JSON.stringify(key)).join(" | ") + ";",
    );
  assert.doesNotMatch(inlined, /\.json|typeof en\b/);
  writeFileSync(localeTypes, inlined);
  const packsByLocale = Object.fromEntries(
    readdirSync("packages/react")
      .filter((name) => /^locale-[\w-]+\.ts$/.test(name))
      .map((name) => [
        "locales/" + name.slice(7, -3),
        "packages/react/" + name,
      ]),
  );
  await build({
    entryPoints: {
      ...packsByLocale,
      index: "packages/react/index.ts",
      motion: "packages/react/motion.tsx",
      headless: "packages/react/headless.ts",
      core: "packages/react/core.ts",
      locales: "packages/react/locales.ts",
    },
    bundle: true,
    splitting: true,
    format: "esm",
    jsx: "automatic",
    target: "es2022",
    external,
    outdir: stage,
    chunkNames: "chunks/[hash]",
  });
  // Core and locale files hold no React state, so server code can call them.
  for (const entry of ["index", "motion", "headless"]) {
    const path = join(stage, entry + ".js");
    writeFileSync(path, '"use client";\n' + readFileSync(path, "utf8"));
  }
  for (const path of ["notices.txt", "LICENSE"])
    cpSync(path, join(stage, path));
  for (const path of ["README.md", "style.css", "assets"])
    cpSync("packages/react/" + path, join(stage, path), { recursive: true });
  delete pkg.private;
  delete pkg.devDependencies;
  delete pkg.dependencies;
  pkg.publishConfig = {
    access: "public",
    registry: "https://registry.npmjs.org/",
  };
  writeFileSync(join(declarations, "react", "style-css.d.ts"), "export {};\n");
  pkg.exports["./style.css"] = {
    types: "./types/react/style-css.d.ts",
    default: "./style.css",
  };
  pkg.types = "./types/react/index.d.ts";
  pkg.main = "./index.js";
  for (const entry of ["index", "core", "locales", "motion", "headless"]) {
    pkg.exports[entry === "index" ? "." : "./" + entry] = {
      types: "./types/react/" + entry + ".d.ts",
      import: "./" + entry + ".js",
      // Jest and require() do not match the import condition.
      default: "./" + entry + ".js",
    };
  }
  delete pkg.exports["./locales/*"];
  for (const entry of Object.keys(packsByLocale)) {
    pkg.exports["./" + entry] = {
      types: "./types/react/locale-" + entry.slice(8) + ".d.ts",
      import: "./" + entry + ".js",
      default: "./" + entry + ".js",
    };
  }
  writeJSON(join(stage, "package.json"), pkg);
  const file = join(packs, pkg.name + "-" + pkg.version + ".tgz");
  run("npm", ["pack", "--pack-destination", packs, "--silent"], stage);
  const contents = execFileSync("tar", ["-tzf", file], { encoding: "utf8" })
    .trim()
    .split("\n");
  for (const required of [
    "package.json",
    "LICENSE",
    "README.md",
    "notices.txt",
    "style.css",
    "types/react/style-css.d.ts",
    "index.js",
    "types/react/index.d.ts",
    "assets/h2.svg",
    "assets/Geist-LICENSE.txt",
  ]) {
    assert(contents.includes("package/" + required), required);
  }
  const packed = JSON.parse(
    execFileSync("tar", ["-xOf", file, "package/package.json"], {
      encoding: "utf8",
    }),
  );
  assert.equal(packed.name, "h2-react-file-browser");
  assert.equal(packed.license, "MIT");
  assert.equal(packed.publishConfig.access, "public");
  assert.deepEqual(packed.peerDependencies, { react: "^19.0.0" });
  assert(!packed.private && !packed.dependencies && !packed.devDependencies);
  assert.doesNotMatch(JSON.stringify(packed), /workspace:|@h2-internal/);
  assert.deepEqual(
    execFileSync("tar", ["-xOf", file, "package/LICENSE"]),
    readFileSync("LICENSE"),
  );
  assert(
    contents.every((path) =>
      /^package\/(?:types\/(?:core|locales|react)\/[\w-]+\.d\.ts|types\/locales\/messages\/[\w-]+\.json|LICENSE|README\.md|notices\.txt|package\.json|(?:index|core|locales|motion|headless|locales\/[\w-]+|chunks\/[\w-]+)\.js|style\.css|assets\/(?:h2\.svg|geist-\d+\.woff2|Geist-LICENSE\.txt))$/.test(
        path,
      ),
    ),
    "Unexpected distribution files",
  );
  const host = manifest("apps/playground").dependencies;
  const types = manifest(".").devDependencies;
  writeJSON(join(app, "package.json"), {
    name: "h2fb-pack-test",
    private: true,
    type: "module",
    dependencies: {
      [pkg.name]: "file:" + file,
      react: host.react,
      "react-dom": host["react-dom"],
      "@types/react": types["@types/react"],
      "@types/react-dom": types["@types/react-dom"],
    },
  });
  run(
    "npm",
    [
      "install",
      "--prefer-offline",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
    ],
    app,
  );
  const entry = join(app, "index.tsx");
  const hostRequire = createRequire(entry);
  const h2fbRequire = createRequire(
    realpathSync(join(app, "node_modules/h2-react-file-browser/index.js")),
  );
  const runtime = realpathSync(hostRequire.resolve("react"));
  for (const from of [
    h2fbRequire,
    createRequire(hostRequire.resolve("react-dom")),
  ]) {
    assert.equal(realpathSync(from.resolve("react")), runtime);
  }
  writeFileSync(
    entry,
    `
 import {renderToStaticMarkup} from "react-dom/server";
 import {FileBrowser,createDropChannel,type FileBrowserProps,type Branding,type HeaderOptions,type FileAction} from "h2-react-file-browser";
 import {type Entry,visibleEntries} from "h2-react-file-browser/core";
 import {createI18n} from "h2-react-file-browser/locales";
 import {MotionFileBrowser} from "h2-react-file-browser/motion";
 import ja from "h2-react-file-browser/locales/ja";
 import zh from "h2-react-file-browser/locales/zh-CN";
 const files: Entry[]=[{id:"sample",parent:"root",name:"Sample.txt",date:1}];
 const brand: Branding = {logo:<img src="/studio.svg" alt="" />,name:"Studio Drive"};
 const header: HeaderOptions = {search:false,language:false,appearance:false,organize:false,commands:false,history:false};
 const alternatives: FileBrowserProps[]=[
 {translations:{ja,"zh-CN":zh},locale:"ja",direction:"auto",settings:{themeEditor:{value:{preset:"soft"},onChange:choice=>choice.primaryColor,preset:"locked"}}},
 {files,bulkRename:true,lazyFolders:{canLoad:f=>!!f.folder,load:async()=>[],onLoaded:()=>{}},
 pagination:{page:1,hasMore:true,onRequest:r=>r.folderId},
 versionHistory:f=>({versions:[{id:f.id,date:1,author:"Jo",size:5}],onRestore:v=>{void v.id}}),
 sharing:()=>({members:[],roles:[],onChange:intent=>{void intent.type}}),
 transfers:{channel:createDropChannel(),panelId:"a",targets:[{id:"b",label:"Team",onDrop:t=>t.ids.length}]}},
 {theme:{preset:"soft",primaryColor:"#006649",dark:{foreground:"white"}},direction:"rtl",filters:true,
 customFilters:[{id:"stars",label:"Stars",predicate:file=>!!file.star}],filterValue:{fileType:"image"},onFilterChange:value=>value.tag,
 shortcuts:{commands:"Mod+P",trash:false},preferences:{key:"test",storage:{getItem:()=>null,setItem(){},removeItem(){}}},
 ref:api=>{api?.resetPreferences()},itemMenu:{placement:"pointer",groups:[{items:["preview","custom:send"]}]}},
 {mode:"picker",multiple:true,accept:["image/*"],onConfirm:rows=>rows.map(f=>f.id),onCancel:()=>{}},
 {ref:handle=>{handle?.clearSelection()},view:"list",currentFolderId:"root",selectedIds:[],sort:"size",searchQuery:"",
  getPermissions:item=>({rename:!item.star}),uploadOptions:{maxFiles:1},onUploadRejected:errors=>errors.map(e=>e.reason),
  columns:[{key:"name"},{key:"owner",render:f=>String(f.metadata)}],renderFileBadge:item=>item.name,renderFolderCard:({folder})=>folder.name},
 {sidebar:false,settings:false},
 {sidebar:{collapsible:true,sections:["navigation",{id:"s",label:"Team",items:[{id:"a",label:"A",onClick:id=>id.toUpperCase()}]}]},
  settings:{items:["theme",{id:"custom",label:"Custom",render:({close})=><button onClick={close}>Close</button>}]}},
 {previewHistory:true,fileOpenMode:"host",onFileOpen:entry=>entry.id},{branding:<strong>Studio</strong>},{branding:false,header:false},{branding:{logo:"/brand.svg"}}];
 // @ts-expect-error Header toggles have boolean values.
 const invalidHeader: FileBrowserProps = {header:{search:"hidden"}};
 const props: FileBrowserProps={branding:brand,header,files:visibleEntries(files,{place:"root",query:"",sort:"name",language:"en"}),
   onFileAction:(action:FileAction)=>action.nextFiles,locale:createI18n("en").language};
 // @ts-expect-error Invalid props must be caught by the published declaration shape.
 const invalid: FileBrowserProps = {readOnly: "yes"};
 console.log(renderToStaticMarkup(<>
 <FileBrowser {...props} readOnly />
 <MotionFileBrowser files={files} header={false} branding={false} motion={false} viewPreset="gallery" skeleton hoverPreview detailsPanel
  gestures={{ pinch:true }} sidebar={{ onWidthChange: width => width.toFixed() }}/>
 </>));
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
  const stylesheet = join(app, "stylesheet.ts");
  writeFileSync(stylesheet, 'import "h2-react-file-browser/style.css";\n');
  run(
    process.execPath,
    [
      tsc,
      "--noEmit",
      "--strict",
      "--noUncheckedSideEffectImports",
      "--target",
      "es2022",
      "--module",
      "esnext",
      "--moduleResolution",
      "bundler",
      stylesheet,
    ],
    app,
  );
  // Verify native ESM resolution as well as a browser bundler.
  run(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      'import { FileBrowser } from "h2-react-file-browser"; if (typeof FileBrowser !== "function") throw Error("missing FileBrowser");',
    ],
    app,
  );
  for (const path of Object.keys(packsByLocale)) {
    run(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        'import pack from "h2-react-file-browser/' +
          path +
          '"; if(!pack.languageName || !pack.root) throw Error("missing catalog")',
      ],
      app,
    );
  }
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
  assert.match(html, /Studio Drive/);
  assert.doesNotMatch(html, /Search files|React File Browser/);
  console.log(
    "Packed consumer passed strict types, shared React and rendering",
  );
  console.log("| Entry | Minified bytes | Gzip bytes |");
  console.log("| --- | ---: | ---: |");
  for (const pkg of [
    "h2-react-file-browser/core",
    "h2-react-file-browser/locales",
    "h2-react-file-browser",
    "h2-react-file-browser/style.css",
    "h2-react-file-browser/motion",
    "h2-react-file-browser/headless",
  ]) {
    const css = pkg.endsWith(".css");
    const { outputFiles, metafile } = await build({
      metafile: true,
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
      loader: { ".woff2": "dataurl", ".svg": "dataurl" },
    });
    assert(
      !Object.keys(metafile.inputs).some((path) =>
        path.includes("/h2-react-file-browser/locales/"),
      ),
      "Optional language in default bundle",
    );
    if (!pkg.endsWith("/motion"))
      assert(
        !Object.keys(metafile.inputs).some((path) =>
          path.includes("/motion.js"),
        ),
        "Motion in default bundle",
      );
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
