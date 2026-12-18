import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const read = (path) => readFileSync(path, "utf8");
const { version } = JSON.parse(read("package.json"));
assert.match(version, /^\d+\.\d+\.\d+$/);
assert(
  read("CHANGELOG.md").includes("## " + version + "\n"),
  "Add the version to the changelog",
);
const sums = [];
for (const dir of ["core", "locales", "react"]) {
  const pkg = JSON.parse(read("packages/" + dir + "/package.json"));
  assert.equal(pkg.version, version, pkg.name + " version mismatch");
  const name = pkg.name.slice(1).replace("/", "-") + "-" + version + ".tgz";
  const path = "dist/packages/" + name;
  const dry = JSON.parse(
    execFileSync(
      "npm",
      [
        "publish",
        "--dry-run",
        "--offline",
        "--ignore-scripts",
        "--json",
        "--access",
        "public",
        "--tag",
        "latest",
        "--registry=https://registry.npmjs.org/",
        "--cache=./dist/npm-cache",
        path,
      ],
      { encoding: "utf8" },
    ),
  );
  assert.equal(dry.id, pkg.name + "@" + version);
  assert(dry.files.some((file) => file.path === "LICENSE"));
  const data = readFileSync(path);
  assert.equal(
    dry.integrity,
    "sha512-" + createHash("sha512").update(data).digest("base64"),
  );
  sums.push(createHash("sha256").update(data).digest("hex") + "  " + name);
  console.log("Dry run verified", dry.id, dry.size, "bytes");
}
writeFileSync("dist/packages/SHA256SUMS", sums.join("\n") + "\n");
