import { parseArgs } from "node:util";
import { PRESETS, PRESET_IDS } from "./domain/presets.js";
import {
  parseOutputFormat,
  parsePresetId,
  parseRenderMode,
  parseVariant,
  renderFormula,
} from "./domain/render.js";
import type { FormulaParams, RenderOptions } from "./domain/types.js";

type MutableFormulaParams = {
  -readonly [K in keyof FormulaParams]: FormulaParams[K];
};

const USAGE = `Usage: ts-prompt-formula [options]

Prints a reusable prompt formula for shipping a clean, zero-bug TypeScript app in one shot.

Options:
  --variant <full|compact|entry>         Formula variant (default: full)
  --preset <generic|cli|api|web|library>  Project preset (default: generic)
  --mode <template|filled>               Keep {{PLACEHOLDER}} tokens or fill them (default: template)
  --goal <text>                          Override APP_GOAL
  --runtime <text>                       Override TARGET_RUNTIME
  --pkg <npm|pnpm|yarn>                  Override PACKAGE_MANAGER
  --test-runner <node:test|vitest>       Override TEST_RUNNER
  --extra <text>                         Override EXTRA_CONSTRAINTS
  --format <text|markdown|json>          Output format (default: text)
  --list-presets                         List presets and exit
  --help, -h                             Show this help and exit

Examples:
  ts-prompt-formula
  ts-prompt-formula --preset cli --mode filled
  ts-prompt-formula --variant compact`;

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
  }).values;
}

function main(argv: readonly string[]): number {
  let values: ReturnType<typeof parseCliArgs>;
  try {
    values = parseCliArgs(argv);
  } catch (error) {
    const reason =
      error instanceof Error ? error.message : "Unknown argument error";
    process.stderr.write(`Error: ${reason}\n\n${USAGE}\n`);
    return 1;
  }

  if (values.help === true) {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }

  if (values["list-presets"] === true) {
    process.stdout.write("Presets:\n");
    for (const id of PRESET_IDS) {
      const preset = PRESETS[id];
      process.stdout.write(
        `  ${preset.id} - ${preset.label}: ${preset.description}\n`,
      );
    }
    return 0;
  }

  const variantInput = values.variant ?? "full";
  const variant = parseVariant(variantInput);
  if (variant === null) {
    process.stderr.write(
      `Error: Unknown variant: ${variantInput}. Expected full, compact, or entry.\n`,
    );
    return 1;
  }

  const presetInput = values.preset ?? "generic";
  const preset = parsePresetId(presetInput);
  if (preset === null) {
    process.stderr.write(
      `Error: Unknown preset: ${presetInput}. Expected generic, cli, api, web, or library.\n`,
    );
    return 1;
  }

  const modeInput = values.mode ?? "template";
  const mode = parseRenderMode(modeInput);
  if (mode === null) {
    process.stderr.write(
      `Error: Unknown mode: ${modeInput}. Expected template or filled.\n`,
    );
    return 1;
  }

  const formatInput = values.format ?? "text";
  const format = parseOutputFormat(formatInput);
  if (format === null) {
    process.stderr.write(
      `Error: Unknown format: ${formatInput}. Expected text, markdown, or json.\n`,
    );
    return 1;
  }

  const overrides: Partial<MutableFormulaParams> = {};
  if (typeof values.goal === "string") {
    overrides.appGoal = values.goal;
  }
  if (typeof values.runtime === "string") {
    overrides.targetRuntime = values.runtime;
  }
  if (typeof values.pkg === "string") {
    overrides.packageManager = values.pkg;
  }
  if (typeof values["test-runner"] === "string") {
    overrides.testRunner = values["test-runner"];
  }
  if (typeof values.extra === "string") {
    overrides.extraConstraints = values.extra;
  }

  const options: RenderOptions = {
    variant,
    preset,
    mode,
    format,
    overrides,
  };
  const result = renderFormula(options);
  if (result.ok) {
    process.stdout.write(`${result.value}\n`);
    return 0;
  }
  process.stderr.write(`Error: ${result.error.message}\n`);
  return 1;
}

process.exitCode = main(process.argv.slice(2));
