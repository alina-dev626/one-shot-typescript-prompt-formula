import { COMPACT_TEMPLATE, ENTRY_TEMPLATE, FULL_TEMPLATE } from "./templates.js";
import { PRESETS } from "./presets.js";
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

function assertNever(value: never): never {
  throw new Error(`Unexpected value: ${String(value)}`);
}

function ok(value: string): Result<string, CliError> {
  return { ok: true, value };
}

function fail(message: string): Result<string, CliError> {
  return { ok: false, error: { code: "invalid-argument", message } };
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

function paramRecord(params: FormulaParams): Readonly<Record<string, string>> {
  return {
    APP_GOAL: params.appGoal,
    PROJECT_KIND: params.projectKind,
    TARGET_RUNTIME: params.targetRuntime,
    PACKAGE_MANAGER: params.packageManager,
    TEST_RUNNER: params.testRunner,
    EXTRA_CONSTRAINTS: params.extraConstraints,
  };
}

function substitute(text: string, params: FormulaParams): string {
  const values = paramRecord(params);
  return text.replace(/\{\{([A-Z_]+)\}\}/g, (match: string, ...args: unknown[]): string => {
    const key = args[0];
    if (typeof key !== "string") {
      return match;
    }
    return values[key] ?? match;
  });
}

function parameterTable(params: FormulaParams): string {
  const rows: readonly (readonly [string, string])[] = [
    ["APP_GOAL", params.appGoal],
    ["PROJECT_KIND", params.projectKind],
    ["TARGET_RUNTIME", params.targetRuntime],
    ["PACKAGE_MANAGER", params.packageManager],
    ["TEST_RUNNER", params.testRunner],
    ["EXTRA_CONSTRAINTS", params.extraConstraints],
  ];
  return rows.map(([key, value]) => `- ${key}: ${value}`).join("\n");
}

export function renderFormula(options: RenderOptions): Result<string, CliError> {
  const variant = parseVariant(options.variant);
  if (variant === null) {
    return fail(`Unknown variant: ${options.variant}. Expected full, compact, or entry.`);
  }
  const preset = parsePresetId(options.preset);
  if (preset === null) {
    return fail(`Unknown preset: ${options.preset}. Expected generic, cli, api, web, or library.`);
  }
  const mode = parseRenderMode(options.mode);
  if (mode === null) {
    return fail(`Unknown mode: ${options.mode}. Expected template or filled.`);
  }
  const format = parseOutputFormat(options.format);
  if (format === null) {
    return fail(`Unknown format: ${options.format}. Expected text, markdown, or json.`);
  }

  const overrides = options.overrides;
  const overrideEntries: readonly (readonly [keyof FormulaParams, string])[] = [
    ["appGoal", "appGoal"],
    ["projectKind", "projectKind"],
    ["targetRuntime", "targetRuntime"],
    ["packageManager", "packageManager"],
    ["testRunner", "testRunner"],
    ["extraConstraints", "extraConstraints"],
  ];
  for (const [key, name] of overrideEntries) {
    const value = overrides[key];
    if (value === undefined) {
      continue;
    }
    if (value.trim() === "") {
      return fail(`Override ${name} must not be empty.`);
    }
    if (key === "packageManager" && parsePackageManager(value) === null) {
      return fail(`Unknown packageManager: ${value}. Expected npm, pnpm, or yarn.`);
    }
    if (key === "testRunner" && parseTestRunner(value) === null) {
      return fail(`Unknown testRunner: ${value}. Expected node:test or vitest.`);
    }
  }

  const params = resolveParams(preset, overrides);
  let formula = templateLines(variant).join("\n");
  if (mode === "filled") {
    formula = substitute(formula, params);
    if (formula.includes("{{")) {
      return fail("Filled output still contains an unreplaced placeholder.");
    }
  }
  const addon = PRESETS[preset].addon;
  if (variant !== "entry" && addon !== null) {
    formula += `\n\n${addon}`;
  }
  if (mode === "template" && (variant === "full" || variant === "compact")) {
    formula += `\n\n---\nParameters (defaults; override with --goal, --runtime, --pkg, --test-runner, --extra):\n${parameterTable(params)}`;
  }

  if (format === "json") {
    const payload: RenderedJson = {
      formula,
      variant,
      preset,
      placeholders: PLACEHOLDER_KEYS,
      appliedParams: params,
    };
    return ok(JSON.stringify(payload, null, 2));
  }
  if (format === "markdown") {
    return ok(`# One-Shot TypeScript Prompt Formula\n\n\`\`\`text\n${formula}\n\`\`\`\n`);
  }
  return ok(formula);
}
