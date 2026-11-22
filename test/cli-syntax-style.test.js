import assert from "node:assert/strict";
import test from "node:test";
import { createTemporaryProject } from "../test-support/temp-project.js";
import { runCli } from "../test-support/run-cli.js";

function configureSourceScope(project) {
  project.writeFile(
    "tightscript.config.json",
    JSON.stringify({ include: ["src/**/*.ts", "src/**/*.tsx"] }),
  );
}

test("CLI rejects lowercase get-prefixed functions, variables, and methods [REQ-031]", (t) => {
  const project = createTemporaryProject(t);
  configureSourceScope(project);
  project.writeFile(
    "src/Names.ts",
    "function getFunction() {}\n" +
      "function existingFunction() {}\n" +
      "const getArrow = () => {};\n" +
      "const getAlias = existingFunction;\n" +
      "const object = {\n" +
      "  getMethod() {},\n" +
      "  getProperty: function () {},\n" +
      "  getAlias: existingFunction,\n" +
      "  getNumber: 1,\n" +
      "};\n" +
      "class Service {\n" +
      "  getClassMethod() {}\n" +
      "}\n" +
      "const shape: {\n" +
      "  getMethod(): void;\n" +
      "  getProperty: () => void;\n" +
      "  ordinaryMethod(): void;\n" +
      "  ordinaryProperty: () => void;\n" +
      "} = {} as never;\n" +
      "function GetAllowed() {}\n" +
      "const getNumber = 1;\n",
  );

  const result = runCli(project.cwd);

  assert.ifError(result.error);
  assert.equal(result.signal, null);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  const diagnostics = result.stderr
    .split("\n")
    .filter((line) => line.includes("[REQ-031]"));
  assert.equal(diagnostics.length, 9, result.stderr);
  assert.deepEqual(
    diagnostics.map((line) => Number(line.match(/:(\d+):\d+ \[REQ-031\]/)?.[1])),
    [1, 3, 4, 6, 7, 8, 12, 15, 16],
  );
  assert.match(result.stderr, /\nFAIL\n$/);
  assert.doesNotMatch(result.stderr, /\[REQ-005\]|GetAllowed|ordinaryMethod|ordinaryProperty/);
});

test("CLI rejects else and else-if branches [REQ-032]", (t) => {
  const project = createTemporaryProject(t);
  configureSourceScope(project);
  project.writeFile(
    "src/ElseBranches.ts",
    "if (condition) {\n" +
      "  const value = 1;\n" +
      "} else {\n" +
      "  const fallback = 2;\n" +
      "}\n" +
      "if (otherCondition) {\n" +
      "  const value = 1;\n" +
      "} else if (thirdCondition) {\n" +
      "  const other = 2;\n" +
      "} else {\n" +
      "  const last = 3;\n" +
      "}\n",
  );

  const result = runCli(project.cwd);

  assert.ifError(result.error);
  assert.equal(result.signal, null);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.equal(
    result.stderr,
    "src/ElseBranches.ts:3:3 [REQ-032] else and else if branches are not permitted.\n" +
      "src/ElseBranches.ts:8:3 [REQ-032] else and else if branches are not permitted.\n" +
      "src/ElseBranches.ts:10:3 [REQ-032] else and else if branches are not permitted.\n" +
      "FAIL\n",
  );
});
