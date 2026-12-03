import assert from "node:assert/strict";
import test from "node:test";
import { createTemporaryProject } from "../test-support/temp-project.js";
import { runCli } from "../test-support/run-cli.js";

function configureSourceScope(project) {
  project.writeFile(
    "tightscript.config.json",
    JSON.stringify({ include: ["src/**/*.ts"] }),
  );
}

test("CLI requires private instance properties and accessors for every class [REQ-022]", (t) => {
  const project = createTemporaryProject(t);
  configureSourceScope(project);
  const cases = [
    [
      "AbstractProperty.ts",
      "abstract class AbstractProperty {\n  abstract value: number;\n}\n",
    ],
    [
      "DtoWithPublicPropertyAndMethod.ts",
      "class DtoWithPublicPropertyAndMethod {\n" +
        "  public id = 1;\n" +
        "  public idValue(): number { return this.id; }\n" +
        "}\n",
    ],
    [
      "ProtectedProperty.ts",
      "class ProtectedProperty {\n  protected value = 1;\n}\n",
    ],
    [
      "PublicGetter.ts",
      "class PublicGetter {\n  get value(): number { return 1; }\n}\n",
    ],
    [
      "PublicSetter.ts",
      "class PublicSetter {\n  set value(next: number) {}\n}\n",
    ],
    [
      "PrivateControls.ts",
      "class PrivateControls {\n" +
        "  private value = 1;\n" +
        "  #hidden = 2;\n" +
        "  private get secret(): number { return this.value; }\n" +
        "  private set secret(next: number) { this.value = next; }\n" +
        "}\n",
    ],
    [
      "StaticControls.ts",
      "class StaticControls {\n" +
        "  static value = 1;\n" +
        "  static get category(): number { return 1; }\n" +
        "  static operation() {}\n" +
        "}\n",
    ],
  ];

  for (const [fileName, contents] of cases) {
    project.writeFile(`src/${fileName}`, contents);
  }

  const result = runCli(project.cwd);

  assert.ifError(result.error);
  assert.equal(result.signal, null);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.equal(
    result.stderr,
    "src/AbstractProperty.ts:2:3 [REQ-022] Instance property or accessor \"value\" must be private.\n" +
      "src/DtoWithPublicPropertyAndMethod.ts:2:3 [REQ-022] Instance property or accessor \"id\" must be private.\n" +
      "src/ProtectedProperty.ts:2:3 [REQ-022] Instance property or accessor \"value\" must be private.\n" +
      "src/PublicGetter.ts:2:3 [REQ-022] Instance property or accessor \"value\" must be private.\n" +
      "src/PublicSetter.ts:2:3 [REQ-022] Instance property or accessor \"value\" must be private.\n" +
      "FAIL\n",
  );
});

test("CLI rejects constructor parameter properties for every class [REQ-040]", (t) => {
  const project = createTemporaryProject(t);
  configureSourceScope(project);
  const cases = [
    [
      "PrivateConstructorParameter.ts",
      "class PrivateConstructorParameter {\n" +
        "  constructor(private value: string) {}\n" +
        "}\n",
    ],
    [
      "ProtectedConstructorParameter.ts",
      "class ProtectedConstructorParameter {\n" +
        "  constructor(protected value: string) {}\n" +
        "}\n",
    ],
    [
      "PublicConstructorParameter.ts",
      "class PublicConstructorParameter {\n" +
        "  constructor(public value: string) {}\n" +
        "}\n",
    ],
    [
      "ReadonlyConstructorParameter.ts",
      "class ReadonlyConstructorParameter {\n" +
        "  constructor(readonly value: string) {}\n" +
        "}\n",
    ],
  ];

  for (const [fileName, contents] of cases) {
    project.writeFile(`src/${fileName}`, contents);
  }

  const result = runCli(project.cwd);

  assert.ifError(result.error);
  assert.equal(result.signal, null);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.equal(
    result.stderr,
    "src/PrivateConstructorParameter.ts:2:15 [REQ-040] Constructor parameter properties are not permitted; declare an explicit class field.\n" +
      "src/ProtectedConstructorParameter.ts:2:15 [REQ-040] Constructor parameter properties are not permitted; declare an explicit class field.\n" +
      "src/PublicConstructorParameter.ts:2:15 [REQ-040] Constructor parameter properties are not permitted; declare an explicit class field.\n" +
      "src/ReadonlyConstructorParameter.ts:2:15 [REQ-040] Constructor parameter properties are not permitted; declare an explicit class field.\n" +
      "FAIL\n",
  );
});

test("CLI accepts a DTO with private fields and public query methods [REQ-022, REQ-040]", (t) => {
  const project = createTemporaryProject(t);
  configureSourceScope(project);
  project.writeFile(
    "src/LoginDto.ts",
    "class LoginDto {\n" +
      "  private readonly loginEmail: string;\n" +
      "  public constructor(email: string) {\n" +
      "    this.loginEmail = email;\n" +
      "  }\n" +
      "  public email(): string { return this.loginEmail; }\n" +
      "}\n",
  );
  project.writeFile(
    "src/StaticState.ts",
    "class StaticState {\n" +
      "  static category = 1;\n" +
      "  static categoryValue(): number { return StaticState.category; }\n" +
      "}\n",
  );

  const result = runCli(project.cwd);

  assert.ifError(result.error);
  assert.equal(result.signal, null);
  assert.equal(result.status, 0);
  assert.equal(result.stdout, "PASS\n");
  assert.equal(result.stderr, "");
});
