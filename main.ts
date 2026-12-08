// One-Shot TypeScript Prompt Formula — competition entry point.
//
// Run with `node main.ts` in the grading sandbox (no network, no build
// step). It writes the distilled entry formula (988 characters, inside
// the 1-1000 character gate) to /output/entry.txt. It uses only Node.js
// builtins and does not depend on any other file in this repository.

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

function writeErrorReason(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Unknown write error";
}

function main(): number {
  const outDir = process.env.ENTRY_OUTPUT_DIR ?? "/output";
  try {
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, "entry.txt"), ENTRY_TEXT, "utf8");
  } catch (error) {
    process.stderr.write(
      `Error: failed to write entry.txt: ${writeErrorReason(error)}\n`,
    );
    return 1;
  }
  process.stdout.write(`${ENTRY_TEXT}\n`);
  return 0;
}

process.exitCode = main();
