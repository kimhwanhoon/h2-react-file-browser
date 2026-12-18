import test from "node:test";
import assert from "node:assert/strict";
import { planRename } from "../packages/core/index.ts";

test("bulk rename checks final sibling names, extension boundaries and literal replacements", () => {
  const items = ["a.txt", "b.txt", ".env", "b.txt"].map((name, i) => ({
    name,
    id: String(i),
    parent: i === 3 ? "other" : "root",
    date: 1,
  }));
  const names = (ids, pattern) => planRename(items, ids, pattern);
  assert.equal(names(["0"], { find: "a", replace: "b" })[0].error, "duplicate");
  assert.deepEqual(
    names(["0", "1"], { find: "a", replace: "b" }).map((r) => r.error),
    ["duplicate", "duplicate"],
  );
  assert.equal(names(["0"], { find: "txt", replace: "md" })[0].name, "a.txt");
  assert.equal(
    names(["0"], { includeExtension: true, find: "txt", replace: "md" })[0]
      .name,
    "a.md",
  );
  assert.deepEqual(
    names(["2", "0"], { prefix: "x", suffix: "-", start: 2 }).map(
      (r) => r.name,
    ),
    ["x.env-2", "xa-3.txt"],
  );
  assert.equal(names(["0"], { prefix: "/" })[0].error, "invalidName");
});
