import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Tests run compiled from dist/tests, so the repository root is two levels up.
const repoRoot = fileURLToPath(new URL("../..", import.meta.url));

interface RunResult {
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
}

function runCli(args: readonly string[]): RunResult {
  const result = spawnSync("node", ["dist/src/cli.js", ...args], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
  };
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

void test("zero-arg run prints the complete full formula and exits 0", () => {
  const result = runCli([]);
  assert.equal(result.status, 0);
  assert.equal(result.stdout.includes("Principal TypeScript Engineer"), true);
  assert.equal(result.stdout.includes("Zero Escape Hatches"), true);
  assert.equal(result.stdout.includes("Verification Receipt"), true);
  assert.equal(result.stdout.includes("{{APP_GOAL}}"), true);
  assert.equal(result.stdout.includes("undefined"), false);
  assert.equal(result.stderr, "");
});

void test("compact variant prints the short formula", () => {
  const full = runCli([]);
  const compact = runCli(["--variant", "compact"]);
  assert.equal(compact.status, 0);
  assert.equal(compact.stdout.includes("Hard Rules:"), true);
  assert.equal(compact.stdout.includes("Verification Receipt"), true);
  assert.equal(compact.stdout.length < full.stdout.length, true);
  assert.equal(compact.stdout.includes("undefined"), false);
});

void test("main.ts writes entry.txt identical to the CLI entry variant", (t) => {
  const outDir = mkdtempSync(join(tmpdir(), "ts-formula-"));
  t.after(() => {
    rmSync(outDir, { recursive: true, force: true });
  });
  const mainRun = spawnSync("node", ["main.ts"], {
    cwd: repoRoot,
    encoding: "utf8",
    env: { ...process.env, ENTRY_OUTPUT_DIR: outDir },
  });
  assert.equal(mainRun.status, 0);
  const entryText = readFileSync(join(outDir, "entry.txt"), "utf8");
  assert.equal(entryText.length >= 1, true);
  assert.equal(entryText.length <= 1000, true);
  assert.equal(Buffer.byteLength(entryText, "utf8") <= 1000, true);
  const cliRun = runCli(["--variant", "entry", "--mode", "template"]);
  assert.equal(cliRun.status, 0);
  assert.equal(cliRun.stdout.trimEnd(), entryText);
});

void test("preset cli in filled mode appends the CLI add-on and fills placeholders", () => {
  const result = runCli(["--preset", "cli", "--mode", "filled"]);
  assert.equal(result.status, 0);
  assert.equal(result.stdout.includes("CLI Add-on"), true);
  assert.equal(result.stdout.includes("{{"), false);
  assert.equal(result.stdout.includes("undefined"), false);
});

void test("preset api and web in filled mode append their add-ons", () => {
  const api = runCli(["--preset", "api", "--mode", "filled"]);
  assert.equal(api.status, 0);
  assert.equal(api.stdout.includes("API Add-on"), true);
  const web = runCli(["--preset", "web", "--mode", "filled"]);
  assert.equal(web.status, 0);
  assert.equal(web.stdout.includes("Web Add-on"), true);
  assert.equal(web.stdout.includes("Browser (Vite)"), true);
});

void test("goal override appears in filled output", () => {
  const result = runCli(["--mode", "filled", "--goal", "Build a todo CLI"]);
  assert.equal(result.status, 0);
  assert.equal(result.stdout.includes("Build a todo CLI"), true);
  assert.equal(result.stdout.includes("{{APP_GOAL}}"), false);
});

void test("json format parses and entry json stays within the gate", () => {
  const result = runCli(["--format", "json"]);
  assert.equal(result.status, 0);
  const record = asRecord(parseJson(result.stdout));
  assert.equal(record.variant, "full");
  assert.equal(record.preset, "generic");
  const formula = asString(record.formula);
  assert.equal(formula.includes("Principal TypeScript Engineer"), true);
  const entry = runCli(["--variant", "entry", "--format", "json"]);
  assert.equal(entry.status, 0);
  const entryRecord = asRecord(parseJson(entry.stdout));
  assert.equal(asString(entryRecord.formula).length <= 1000, true);
});

void test("markdown format wraps the formula in a fenced block", () => {
  const result = runCli(["--format", "markdown"]);
  assert.equal(result.status, 0);
  assert.equal(result.stdout.includes("# One-Shot TypeScript Prompt Formula"), true);
  assert.equal(result.stdout.includes("```text"), true);
});

void test("list-presets, help, and -h exit 0", () => {
  const presets = runCli(["--list-presets"]);
  assert.equal(presets.status, 0);
  for (const id of ["generic", "cli", "api", "web", "library"]) {
    assert.equal(presets.stdout.includes(id), true);
  }
  const help = runCli(["--help"]);
  assert.equal(help.status, 0);
  assert.equal(help.stdout.includes("Usage:"), true);
  const shortHelp = runCli(["-h"]);
  assert.equal(shortHelp.status, 0);
  assert.equal(shortHelp.stdout.includes("Usage:"), true);
});

void test("invalid preset, variant, pkg, and test-runner fail cleanly", () => {
  const cases: readonly (readonly string[])[] = [
    ["--preset", "foo"],
    ["--variant", "mega"],
    ["--pkg", "bun"],
    ["--test-runner", "jest"],
  ];
  for (const args of cases) {
    const result = runCli(args);
    assert.equal(result.status === 0, false);
    assert.equal(result.stderr.length > 0, true);
    assert.equal(result.stdout.includes("Principal TypeScript Engineer"), false);
    assert.equal(result.stdout.includes("undefined"), false);
    assert.equal(result.stderr.includes("undefined"), false);
  }
});

void test("unknown flag and empty goal fail cleanly", () => {
  const unknown = runCli(["--nope"]);
  assert.equal(unknown.status === 0, false);
  assert.equal(unknown.stderr.length > 0, true);
  const emptyGoal = runCli(["--goal", ""]);
  assert.equal(emptyGoal.status === 0, false);
  assert.equal(emptyGoal.stderr.includes("must not be empty"), true);
});
