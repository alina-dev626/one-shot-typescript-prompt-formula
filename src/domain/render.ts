import { PRESETS } from "./presets.js";
import { COMPACT_TEMPLATE, ENTRY_TEMPLATE, FULL_TEMPLATE } from "./templates.js";
import type {
  CliError,
  FormulaParams,
  OutputFormat,
  PresetId,
  RenderMode,
  RenderOptions,
  RenderedJson,
  Result,
  Variant,
} from "./types.js";

export const PLACEHOLDER_KEYS: readonly string[] = [
  "APP_GOAL",
  "PROJECT_KIND",
  "TARGET_RUNTIME",
  "PACKAGE_MANAGER",
  "TEST_RUNNER",
  "EXTRA_CONSTRAINTS",
];

const PLACEHOLDER_PATTERN = /\{\{([A-Z_]+)\}\}/g;

export function parseVariant(value: string): Variant | null {
  if (value === "full" || value === "compact" || value === "entry") {
    return value;
  }
  return null;
}

export function parsePresetId(value: string): PresetId | null {
  if (
    value === "generic" ||
    value === "cli" ||
    value === "api" ||
    value === "web" ||
    value === "library"
  ) {
    return value;
  }
  return null;
}

export function parseRenderMode(value: string): RenderMode | null {
  if (value === "template" || value === "filled") {
    return value;
  }
  return null;
}

export function parseOutputFormat(value: string): OutputFormat | null {
  if (value === "text" || value === "markdown" || value === "json") {
    return value;
  }
  return null;
}

export function parsePackageManager(value: string): string | null {
  if (value === "npm" || value === "pnpm" || value === "yarn") {
    return value;
  }
  return null;
}

export function parseTestRunner(value: string): string | null {
  if (value === "node:test" || value === "vitest") {
    return value;
  }
  return null;
}

function assertNever(value: never): never {
  throw new Error(`Unexpected value: ${String(value)}`);
}

function templateLines(variant: Variant): readonly string[] {
  switch (variant) {
    case "full":
      return FULL_TEMPLATE;
    case "compact":
      return COMPACT_TEMPLATE;
    case "entry":
      return ENTRY_TEMPLATE;
    default:
      return assertNever(variant);
  }
}

export function resolveParams(
  preset: PresetId,
  overrides: Readonly<Partial<FormulaParams>>,
): FormulaParams {
  const base = PRESETS[preset].params;
  return {
    appGoal: overrides.appGoal ?? base.appGoal,
    projectKind: overrides.projectKind ?? base.projectKind,
    targetRuntime: overrides.targetRuntime ?? base.targetRuntime,
    packageManager: overrides.packageManager ?? base.packageManager,
    testRunner: overrides.testRunner ?? base.testRunner,
    extraConstraints: overrides.extraConstraints ?? base.extraConstraints,
  };
}

function substitute(text: string, params: FormulaParams): string {
  const values: Readonly<Record<string, string>> = {
    APP_GOAL: params.appGoal,
    PROJECT_KIND: params.projectKind,
    TARGET_RUNTIME: params.targetRuntime,
    PACKAGE_MANAGER: params.packageManager,
    TEST_RUNNER: params.testRunner,
    EXTRA_CONSTRAINTS: params.extraConstraints,
  };
  return text.replace(PLACEHOLDER_PATTERN, (match: string, key: string): string => {
    const value = values[key];
    return value === undefined ? match : value;
  });
}

function parameterTable(params: FormulaParams): string {
  return [
    "",
    "---",
    "Parameters (defaults; override with --goal, --runtime, --pkg, --test-runner, --extra):",
    `- APP_GOAL: ${params.appGoal}`,
    `- PROJECT_KIND: ${params.projectKind}`,
    `- TARGET_RUNTIME: ${params.targetRuntime}`,
    `- PACKAGE_MANAGER: ${params.packageManager}`,
    `- TEST_RUNNER: ${params.testRunner}`,
    `- EXTRA_CONSTRAINTS: ${params.extraConstraints}`,
  ].join("\n");
}

function invalid(message: string): Result<string, CliError> {
  return { ok: false, error: { code: "invalid-argument", message } };
}

export function renderFormula(options: RenderOptions): Result<string, CliError> {
  const variant = parseVariant(options.variant);
  if (variant === null) {
    return invalid(`Unknown variant: ${options.variant}. Expected full, compact, or entry.`);
  }
  const preset = parsePresetId(options.preset);
  if (preset === null) {
    return invalid(`Unknown preset: ${options.preset}. Expected generic, cli, api, web, or library.`);
  }
  const mode = parseRenderMode(options.mode);
  if (mode === null) {
    return invalid(`Unknown mode: ${options.mode}. Expected template or filled.`);
  }
  const format = parseOutputFormat(options.format);
  if (format === null) {
    return invalid(`Unknown format: ${options.format}. Expected text, markdown, or json.`);
  }
  const overrideEntries: readonly (readonly [
    string,
    string | undefined,
    ((candidate: string) => string | null) | null,
    string,
  ])[] = [
    ["appGoal", options.overrides.appGoal, null, ""],
    ["projectKind", options.overrides.projectKind, null, ""],
    ["targetRuntime", options.overrides.targetRuntime, null, ""],
    ["packageManager", options.overrides.packageManager, parsePackageManager, "npm, pnpm, or yarn"],
    ["testRunner", options.overrides.testRunner, parseTestRunner, "node:test or vitest"],
    ["extraConstraints", options.overrides.extraConstraints, null, ""],
  ];
  for (const [name, value, parse, expected] of overrideEntries) {
    if (value === undefined) {
      continue;
    }
    if (value.trim() === "") {
      return invalid(`Override ${name} must not be empty.`);
    }
    if (parse === null) {
      continue;
    }
    if (parse(value) === null) {
      return invalid(`Unknown ${name}: ${value}. Expected ${expected}.`);
    }
  }

  const params = resolveParams(preset, options.overrides);
  const baseText = templateLines(variant).join("\n");
  const substituted = mode === "filled" ? substitute(baseText, params) : baseText;
  if (mode === "filled" && substituted.includes("{{")) {
    return invalid("Filled output still contains an unreplaced placeholder.");
  }
  const addon = variant === "entry" ? null : PRESETS[preset].addon;
  const withAddon = addon === null ? substituted : `${substituted}\n\n${addon}`;
  const appendTable = mode === "template" && (variant === "full" || variant === "compact");
  const formula = appendTable ? `${withAddon}\n${parameterTable(params)}` : withAddon;

  if (format === "json") {
    const payload: RenderedJson = {
      formula,
      variant,
      preset,
      placeholders: PLACEHOLDER_KEYS,
      appliedParams: params,
    };
    return { ok: true, value: JSON.stringify(payload, null, 2) };
  }
  if (format === "markdown") {
    return {
      ok: true,
      value: `# One-Shot TypeScript Prompt Formula\n\n\`\`\`text\n${formula}\n\`\`\`\n`,
    };
  }
  return { ok: true, value: formula };
}
