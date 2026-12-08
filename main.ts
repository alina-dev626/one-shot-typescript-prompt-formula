/**
 * Competition entry point (kit: program/v1).
 *
 * The grader runs `node main.ts` in a sandbox with no network and reads
 * /output/entry.txt. This file is deliberately self-contained: it imports
 * only node builtins, so it runs under plain Node type stripping with no
 * build step and no dependency on the rest of the repository.
 *
 * The entry text below mirrors src/domain/templates.ts ENTRY_TEMPLATE
 * exactly. tests/cli.test.ts asserts that running this file writes the same
 * text the CLI renders with --variant entry. Keep the two in sync.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENTRY_LINES: readonly string[] = [
  "You are a Principal TypeScript Engineer. Ship {{APP_GOAL}} ({{PROJECT_KIND}}, {{TARGET_RUNTIME}}, {{PACKAGE_MANAGER}} + {{TEST_RUNNER}}) in one pass.",
  "",
  "Non-negotiable:",
  "1. Strict types: tsconfig strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes, noImplicitOverride, useUnknownInCatchVariables. Model state: readonly types/unions.",
  "2. Zero escape hatches: never any type, as any, non-null !, @ts-ignore, @ts-expect-error, eslint-disable, TODO, empty catch. Validate untrusted input at boundaries.",
  "3. Explicit errors: catch (e: unknown); typed Result<T,E> or typed errors with cause (either OK); no floating promises; fail fast.",
  "4. Tests + gates: pure core, thin I/O; test happy/boundary/error paths. Pass typecheck, lint --max-warnings=0, test, build after the final edit.",
  "5. Verify before claiming done: run gates + smoke (--help, happy path, bad input), fix root causes, output Verification Receipt: files, commands, exit codes, counts, 0 banned patterns, unverified assumptions.",
];

const ENTRY_TEXT = ENTRY_LINES.join("\n");

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown write error";
}

function main(): number {
  const outputDir = process.env.ENTRY_OUTPUT_DIR ?? "/output";
  try {
    mkdirSync(outputDir, { recursive: true });
    writeFileSync(join(outputDir, "entry.txt"), ENTRY_TEXT, "utf8");
  } catch (error) {
    process.stderr.write(`Error: failed to write entry.txt: ${errorMessage(error)}\n`);
    return 1;
  }
  process.stdout.write(`${ENTRY_TEXT}\n`);
  return 0;
}

process.exitCode = main();
