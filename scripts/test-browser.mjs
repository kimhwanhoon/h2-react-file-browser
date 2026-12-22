import { spawn } from "node:child_process";
import { availableParallelism } from "node:os";

// Each suite starts its own browsers, so suites can share the machine.
const suites = [
  "features",
  "isolation",
  "embed",
  "forms",
  "motion",
  "ui17",
  "files18",
  "bulk-selection",
  "host-input",
  "host-runtime",
  "polish",
  "host-content",
  "actions",
  "finding",
  "saving",
  "host-api",
  "large-folders",
  "dx",
  "host-feedback",
  "touch",
  "navigation",
  "integration",
  "personalization",
  "advanced",
  "languages",
  "sidebar",
  "settings",
  "branding",
  "progress",
  "accessibility",
  "examples",
];
const jobs =
  Number(process.env.H2_TEST_JOBS) ||
  Math.max(1, Math.min(5, availableParallelism() >> 1));
const failed = [];

function run(name, ...args) {
  return new Promise((done) => {
    const started = Date.now();
    const child = spawn(process.execPath, [
      "scripts/" + name + ".mjs",
      ...args,
    ]);
    let output = "";
    for (const stream of [child.stdout, child.stderr])
      stream.on("data", (chunk) => (output += chunk));
    child.on("close", (code) => {
      const time = Math.round((Date.now() - started) / 1000) + "s";
      console.log(
        `\n${code === 0 ? "PASS" : "FAIL"} ${name} (${time})\n${output}`,
      );
      if (code !== 0) failed.push(name);
      done();
    });
  });
}

const queue = [...suites];
await Promise.all(
  Array.from({ length: jobs }, async () => {
    for (let name = queue.shift(); name; name = queue.shift()) await run(name);
  }),
);
// Timing limits need the machine to themselves.
await run("benchmark", "--verify");
if (failed.length) {
  console.error("Failed browser suites: " + failed.join(", "));
  process.exitCode = 1;
}
