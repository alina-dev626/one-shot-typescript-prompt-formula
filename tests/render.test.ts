import test from "node:test";
import assert from "node:assert/strict";
import { renderFormula, resolveParams } from "../src/domain/render.js";
import { ENTRY_TEMPLATE } from "../src/domain/templates.js";
import type { CliError, RenderOptions, Result } from "../src/domain/types.js";

function baseOptions(overrides: Partial<RenderOptions>): RenderOptions {
  return {
    variant: "full",
    preset: "generic",
    mode: "template",
    format: "text",
    overrides: {},
    ...overrides,
  };
}

function expectOk(result: Result<string, CliError>): string {
  if (result.ok) {
    return result.value;
  }
  assert.fail(`expected ok result, got error: ${result.error.message}`);
}

function parseJson(text: string): unknown {
  return JSON.parse(text) as unknown;
}

function asRecord(value: unknown): Record<string, unknown> {
  assert.equal(typeof value, "object");
  assert.equal(value === null, false);
  return value as Record<string, unknown>;
}

function asString(value: unknown): string {
  assert.equal(typeof value, "string");
  return value as string;
}

void test("full template mode keeps placeholders and the parameter table", () => {
  const value = expectOk(renderFormula(baseOptions({})));
  assert.equal(value.includes("Principal TypeScript Engineer"), true);
  assert.equal(value.includes("Zero Escape Hatches"), true);
  assert.equal(value.includes("Verification Receipt"), true);
  assert.equal(value.includes("{{APP_GOAL}}"), true);
  assert.equal(value.includes("Parameters (defaults"), true);
});

void test("full filled mode substitutes every placeholder", () => {
  const value = expectOk(
    renderFormula(
      baseOptions({
        mode: "filled",
        overrides: { appGoal: "Build a deterministic JSON log filter CLI" },
      }),
    ),
  );
  assert.equal(value.includes("{{"), false);
  assert.equal(value.includes("Build a deterministic JSON log filter CLI"), true);
});

void test("compact variant is shorter than full and keeps the receipt requirement", () => {
  const full = expectOk(renderFormula(baseOptions({})));
  const compact = expectOk(renderFormula(baseOptions({ variant: "compact" })));
  assert.equal(compact.length < full.length, true);
  assert.equal(compact.includes("Verification Receipt"), true);
  assert.equal(compact.includes("Hard Rules:"), true);
});

void test("entry variant fits the 1 to 1000 character gate and matches the template", () => {
  const value = expectOk(renderFormula(baseOptions({ variant: "entry" })));
  assert.equal(value, ENTRY_TEMPLATE.join("\n"));
  assert.equal(value.length >= 1, true);
  assert.equal(value.length <= 1000, true);
  assert.equal(Buffer.byteLength(value, "utf8") <= 1000, true);
  for (const marker of [
    "Strict types",
    "Zero escape hatches",
    "Explicit errors",
    "Tests + gates",
    "Verification Receipt",
  ]) {
    assert.equal(value.includes(marker), true);
  }
  assert.equal(value.includes("{{APP_GOAL}}"), true);
});

void test("blind-test wording fixes are present in every variant", () => {
  const full = expectOk(renderFormula(baseOptions({})));
  for (const marker of [
    "must state the application's inputs, outputs, and key behaviors",
    "where you branch over a union",
    "a hand-written guard alone suffices",
    "non-null assertions",
    "all tests passing",
    "either approach alone suffices",
    "resources the app actually holds",
    "Dev-only type packages",
    "malformed-input run",
  ]) {
    assert.equal(full.includes(marker), true, marker);
  }
  const compact = expectOk(renderFormula(baseOptions({ variant: "compact" })));
  for (const marker of [
    "must state inputs, outputs, and key behavior",
    "non-null `!`",
    "(either suffices)",
    "a guard alone suffices",
    "resources the app actually holds",
    "Smoke-run the built entry point",
    "Dev-only type packages",
  ]) {
    assert.equal(compact.includes(marker), true, marker);
  }
  const entry = expectOk(renderFormula(baseOptions({ variant: "entry" })));
  for (const marker of [
    "non-null !",
    "(either OK)",
    "smoke (--help, happy path, bad input)",
  ]) {
    assert.equal(entry.includes(marker), true, marker);
  }
  assert.equal(entry.length, 988);
  const cli = expectOk(
    renderFormula(baseOptions({ preset: "cli", mode: "filled" })),
  );
  assert.equal(cli.includes("naming the line, exit 1"), true);
  assert.equal(cli.includes("usage errors exit 2"), true);
});

void test("entry filled mode substitutes placeholders and stays within the gate", () => {
  const value = expectOk(renderFormula(baseOptions({ variant: "entry", mode: "filled" })));
  assert.equal(value.includes("{{"), false);
  assert.equal(value.length <= 1000, true);
  assert.equal(value.includes("(cli, Node.js 22 (ESM), npm + node:test)"), true);
});

void test("presets append their add-on, generic appends none", () => {
  const cases: readonly (readonly [string, string])[] = [
    ["cli", "CLI Add-on"],
    ["api", "API Add-on"],
    ["web", "Web Add-on"],
    ["library", "Library Add-on"],
  ];
  for (const [preset, marker] of cases) {
    const value = expectOk(renderFormula(baseOptions({ preset, mode: "filled" })));
    assert.equal(value.includes(marker), true);
  }
  const generic = expectOk(renderFormula(baseOptions({ preset: "generic", mode: "filled" })));
  assert.equal(generic.includes("Add-on"), false);
});

void test("invalid variant, preset, mode, and format are rejected", () => {
  const bad: readonly RenderOptions[] = [
    baseOptions({ variant: "mega" }),
    baseOptions({ preset: "nope" }),
    baseOptions({ mode: "sideways" }),
    baseOptions({ format: "yaml" }),
  ];
  for (const options of bad) {
    const result = renderFormula(options);
    assert.equal(result.ok, false);
  }
});

void test("empty overrides and out-of-list enum overrides are rejected", () => {
  assert.equal(renderFormula(baseOptions({ overrides: { appGoal: "" } })).ok, false);
  assert.equal(renderFormula(baseOptions({ overrides: { appGoal: "   " } })).ok, false);
  assert.equal(renderFormula(baseOptions({ overrides: { packageManager: "bun" } })).ok, false);
  assert.equal(renderFormula(baseOptions({ overrides: { testRunner: "jest" } })).ok, false);
});

void test("json format parses and carries formula, variant, preset, and params", () => {
  const value = expectOk(renderFormula(baseOptions({ variant: "entry", format: "json" })));
  const record = asRecord(parseJson(value));
  assert.equal(record.variant, "entry");
  assert.equal(record.preset, "generic");
  const formula = asString(record.formula);
  assert.equal(formula.length <= 1000, true);
  assert.equal(formula.includes("Principal TypeScript Engineer"), true);
  const params = asRecord(record.appliedParams);
  assert.equal(params.testRunner, "node:test");
});

void test("markdown format wraps the formula in a fenced block", () => {
  const value = expectOk(renderFormula(baseOptions({ format: "markdown" })));
  assert.equal(value.startsWith("# One-Shot TypeScript Prompt Formula"), true);
  assert.equal(value.includes("```text"), true);
  assert.equal(value.includes("Principal TypeScript Engineer"), true);
});

void test("resolveParams applies preset defaults and lets overrides win", () => {
  const cliParams = resolveParams("cli", {});
  assert.equal(cliParams.projectKind, "cli");
  assert.equal(cliParams.testRunner, "node:test");
  const overridden = resolveParams("cli", { testRunner: "vitest", packageManager: "pnpm" });
  assert.equal(overridden.testRunner, "vitest");
  assert.equal(overridden.packageManager, "pnpm");
  assert.equal(overridden.projectKind, "cli");
});
