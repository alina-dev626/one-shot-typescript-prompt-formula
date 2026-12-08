import type { FormulaParams, Preset, PresetId } from "./types.js";

export const DEFAULT_PARAMS: FormulaParams = {
  appGoal: "Build the requested application cleanly from specification",
  projectKind: "cli",
  targetRuntime: "Node.js 22 (ESM)",
  packageManager: "npm",
  testRunner: "node:test",
  extraConstraints: "Zero external runtime dependencies unless strictly justified",
};

export const PRESET_IDS: readonly PresetId[] = [
  "generic",
  "cli",
  "api",
  "web",
  "library",
];

export const PRESETS: Readonly<Record<PresetId, Preset>> = {
  generic: {
    id: "generic",
    label: "Generic",
    description: "General purpose defaults with placeholders kept for reuse.",
    params: DEFAULT_PARAMS,
    addon: null,
  },
  cli: {
    id: "cli",
    label: "CLI",
    description: "Command line tool with strict argv handling and exit codes.",
    params: {
      ...DEFAULT_PARAMS,
      projectKind: "cli",
      extraConstraints: "Zero external runtime dependencies unless strictly justified",
    },
    addon:
      "CLI Add-on: Validate argv and stdin strictly; write machine/primary output to stdout and diagnostics to stderr; support --help; malformed input fails fast naming the line, exit 1; usage errors exit 2; runtime failures exit non-zero.",
  },
  api: {
    id: "api",
    label: "API",
    description: "HTTP API service with typed error envelopes and graceful shutdown.",
    params: {
      ...DEFAULT_PARAMS,
      projectKind: "api",
      extraConstraints: "Typed JSON error envelopes; request timeouts; graceful SIGINT/SIGTERM shutdown",
    },
    addon:
      "API Add-on: Validate request params/headers/bodies at route entry; return typed JSON error envelopes with proper HTTP status codes; enforce request timeouts and graceful SIGINT/SIGTERM shutdown.",
  },
  web: {
    id: "web",
    label: "Web",
    description: "Browser app with strict state transitions and safe rendering.",
    params: {
      ...DEFAULT_PARAMS,
      projectKind: "web",
      targetRuntime: "Browser (Vite)",
      extraConstraints: "Strict state transitions (idle/loading/ready/error); async cancellation handling; WCAG AA accessible UI",
    },
    addon:
      "Web Add-on: Enforce strict state transitions (idle/loading/ready/error), handle async cancellation/race conditions, escape/sanitize untrusted content, and keep UI logic separated from state reducers.",
  },
  library: {
    id: "library",
    label: "Library",
    description: "Reusable library with an explicit public API and no import side effects.",
    params: {
      ...DEFAULT_PARAMS,
      projectKind: "library",
      extraConstraints: "Tree-shakeable ESM+CJS; explicit public API types from a single barrel entry",
    },
    addon:
      "Library Add-on: Export explicit public API types from a single barrel entry, forbid leaking internal mutable state, avoid side effects on import, and include edge-case contract tests for every exported function.",
  },
};
