import assert from "node:assert/strict";
import test from "node:test";
import { liveProgress } from "../packages/react/progress.ts";
test("progress uses live files and only the latest record per ID", () => {
  const items = [
    { id: "a" },
    { id: "b" },
    { id: "c", deleted: true },
    { id: "f", folder: true },
  ];
  const rows = liveProgress(items, [
    ...["a", "b", "c", "f", "missing"].map((id) => ({ id, status: "failed" })),
    { id: "b", status: "active", percent: 120 },
  ]);
  assert.deepEqual(
    rows.map((x) => x.item.id),
    ["a", "b"],
  );
  assert.equal(rows[1].percent, 100);
  assert.deepEqual(liveProgress(items, []), []);
});
