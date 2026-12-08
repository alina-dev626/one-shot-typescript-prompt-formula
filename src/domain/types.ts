export type Variant = "full" | "compact" | "entry";
export type PresetId = "generic" | "cli" | "api" | "web" | "library";
export type RenderMode = "template" | "filled";
export type OutputFormat = "text" | "markdown" | "json";

export interface FormulaParams {
  readonly appGoal: string;
  readonly projectKind: string;
  readonly targetRuntime: string;
  readonly packageManager: string;
  readonly testRunner: string;
  readonly extraConstraints: string;
}

export interface CliError {
  readonly code: string;
  readonly message: string;
}

export type Result<T, E> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

export interface Preset {
  readonly id: PresetId;
  readonly label: string;
  readonly description: string;
  readonly params: FormulaParams;
  readonly addon: string | null;
}

export interface RenderOptions {
  readonly variant: string;
  readonly preset: string;
  readonly mode: string;
  readonly format: string;
  readonly overrides: Readonly<Partial<FormulaParams>>;
}

export interface RenderedJson {
  readonly formula: string;
  readonly variant: Variant;
  readonly preset: PresetId;
  readonly placeholders: readonly string[];
  readonly appliedParams: FormulaParams;
}
