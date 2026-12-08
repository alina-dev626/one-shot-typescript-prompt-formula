import { parseArgs } from "node:util";
import { PRESETS, PRESET_IDS } from "./domain/presets.js";
import {
  parseOutputFormat,
  parsePresetId,
  parseRenderMode,
  parseVariant,
  renderFormula,
} from "./domain/render.js";
import type { FormulaParams } from "./domain/types.js";

const USAGE_LINES: readonly string[] = [
  "Usage: ts-prompt-formula [options]",
  "",
  "Prints a reusable prompt formula for shipping a clean, zero-bug TypeScript app in one shot.",
  "",
  "Options:",
  "  --variant <full|compact|entry>         Formula variant (default: full)",
  "  --preset <generic|cli|api|web|library>  Project preset (default: generic)",
  "  --mode <template|filled>               Keep {{PLACEHOLDER}} tokens or fill them (default: template)",
  "  --goal <text>                          Override APP_GOAL",
  "  --runtime <text>                       Override TARGET_RUNTIME",
  "  --pkg <npm|pnpm|yarn>                  Override PACKAGE_MANAGER",
  "  --test-runner <node:test|vitest>       Override TEST_RUNNER",
  "  --extra <text>                         Override EXTRA_CONSTRAINTS",
  "  --format <text|markdown|json>          Output format (default: text)",
  "  --list-presets                         List presets and exit",
  "  --help, -h                             Show this help and exit",
  "",
  "Examples:",
  "  ts-prompt-formula",
  "  ts-prompt-formula --preset cli --mode filled",
  "  ts-prompt-formula --variant compact",
];

const USAGE = USAGE_LINES.join("\n");

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown argument error";
}

function printError(message: string): void {
  process.stderr.write(`Error: ${message}\n\n${USAGE}\n`);
}

function listPresets(): string {
  const lines: string[] = ["Presets:"];
  for (const id of PRESET_IDS) {
    const preset = PRESETS[id];
    lines.push(`  ${preset.id} - ${preset.label}: ${preset.description}`);
  }
  return lines.join("\n");
}

function parseCliArgs(argv: readonly string[]) {
  return parseArgs({
    args: [...argv],
    options: {
      variant: { type: "string" },
      preset: { type: "string" },
      mode: { type: "string" },
      goal: { type: "string" },
      runtime: { type: "string" },
      pkg: { type: "string" },
      "test-runner": { type: "string" },
      extra: { type: "string" },
      format: { type: "string" },
      "list-presets": { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
    allowPositionals: false,
  });
}

type MutableOverrides = { -readonly [K in keyof FormulaParams]?: FormulaParams[K] };

function setOverride(
  overrides: MutableOverrides,
  key: keyof FormulaParams,
  value: string | undefined,
): void {
  if (value === undefined) {
    return;
  }
  overrides[key] = value;
}

function main(argv: readonly string[]): number {
  let parsed: ReturnType<typeof parseCliArgs>;
  try {
    parsed = parseCliArgs(argv);
  } catch (error) {
    printError(errorMessage(error));
    return 1;
  }
  const values = parsed.values;
  if (values.help === true) {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }
  if (values["list-presets"] === true) {
    process.stdout.write(`${listPresets()}\n`);
    return 0;
  }
  const variant = parseVariant(values.variant ?? "full");
  if (variant === null) {
    printError(`Unknown variant: ${values.variant ?? "full"}. Expected full, compact, or entry.`);
    return 1;
  }
  const preset = parsePresetId(values.preset ?? "generic");
  if (preset === null) {
    printError(`Unknown preset: ${values.preset ?? "generic"}. Expected generic, cli, api, web, or library.`);
    return 1;
  }
  const mode = parseRenderMode(values.mode ?? "template");
  if (mode === null) {
    printError(`Unknown mode: ${values.mode ?? "template"}. Expected template or filled.`);
    return 1;
  }
  const format = parseOutputFormat(values.format ?? "text");
  if (format === null) {
    printError(`Unknown format: ${values.format ?? "text"}. Expected text, markdown, or json.`);
    return 1;
  }
  const overrides: MutableOverrides = {};
  setOverride(overrides, "appGoal", values.goal);
  setOverride(overrides, "targetRuntime", values.runtime);
  setOverride(overrides, "packageManager", values.pkg);
  setOverride(overrides, "testRunner", values["test-runner"]);
  setOverride(overrides, "extraConstraints", values.extra);
  const result = renderFormula({ variant, preset, mode, format, overrides });
  if (result.ok) {
    process.stdout.write(`${result.value}\n`);
    return 0;
  }
  printError(result.error.message);
  return 1;
}

process.exitCode = main(process.argv.slice(2));
