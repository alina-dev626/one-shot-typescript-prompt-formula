[![make.fun](https://make.fun/badge/u-gabrieldo-one-shot-typescript-prompt-formula-7166b351.svg)](https://make.fun/bounty/u-gabrieldo-one-shot-typescript-prompt-formula-7166b351)
[![rank](https://make.fun/badge/u-gabrieldo-one-shot-typescript-prompt-formula-7166b351/alina-dev626/one-shot-typescript-prompt-formula/rank.svg)](https://make.fun/bounty/u-gabrieldo-one-shot-typescript-prompt-formula-7166b351)
[![reward](https://make.fun/badge/u-gabrieldo-one-shot-typescript-prompt-formula-7166b351/alina-dev626/one-shot-typescript-prompt-formula/reward.svg)](https://make.fun/bounty/u-gabrieldo-one-shot-typescript-prompt-formula-7166b351)

# One-Shot TypeScript Prompt Formula

A small program that writes out a reusable prompt formula: the text a developer pastes to an AI coding agent to produce a clean, zero-bug TypeScript app in a single pass.

## Quick start

```sh
npm install
npm start
```

That prints the full formula to stdout. Three copy-paste examples:

```sh
npm start
npm start -- --preset cli --mode filled
npm start -- --variant compact
```

## How this covers the five judging criteria

| # | What the judge weighs | How this entry covers it |
| --- | --- | --- |
| 1 | A reusable prompt formula an AI coding agent can be handed to ship a clean, zero-bug TypeScript app in one shot | The formula sets the role (Principal TypeScript Engineer), the goal, and the one-pass delivery contract up front. |
| 2 | Concrete engineering constraints: strict typing with no escape hatches, explicit error handling, tests, and a clean build and lint gate named as non-negotiable | The formula names the exact `tsconfig` flags, bans `any` / `as any` / `!` / `@ts-ignore` / `eslint-disable` / `TODO` / empty `catch`, requires `unknown` catches with typed `Result<T, E>`, deterministic tests, and `typecheck` / `lint` / `test` / `build` gates. |
| 3 | A verification loop that tells the agent how to check its own work and what proof it must show before calling the app shipped | The formula ends with a mandatory self-verification protocol and a Verification Receipt: file inventory, gate evidence with exit codes and counts, escape-hatch audit, and honest scope disclosure. |
| 4 | Reusability across projects through placeholders, parameters or short variants | `{{APP_GOAL}}`, `{{PROJECT_KIND}}`, `{{TARGET_RUNTIME}}`, `{{PACKAGE_MANAGER}}`, `{{TEST_RUNNER}}`, `{{EXTRA_CONSTRAINTS}}` plus `--preset cli|api|web|library`, `--mode template|filled`, and `full` / `compact` / `entry` variants. |
| 5 | Clarity and economy: paste it as written, follow it without decoding jargon, get value from every line | Zero-arg run prints a clean, ready-to-paste text; the `entry` variant is the same formula distilled to under 1000 characters with nothing wasted. |

## The entry program

`main.ts` at the repository root is the competition entry point: run `node main.ts` and it writes the distilled formula (988 characters, inside the 1–1000 character gate) to `/output/entry.txt`. It is self-contained — it imports only Node builtins — so it runs in the grading sandbox with no build step and no network. The text mirrors `src/domain/templates.ts` (`ENTRY_TEMPLATE`); `tests/cli.test.ts` asserts the two stay identical.

## CLI reference

```sh
node dist/src/cli.js [options]
```

| Option | Values | Default |
| --- | --- | --- |
| `--variant` | `full` / `compact` / `entry` | `full` |
| `--preset` | `generic` / `cli` / `api` / `web` / `library` | `generic` |
| `--mode` | `template` (keep `{{PLACEHOLDER}}` tokens) / `filled` (substitute them) | `template` |
| `--goal`, `--runtime`, `--pkg`, `--test-runner`, `--extra` | Override one parameter | preset default |
| `--format` | `text` / `markdown` / `json` | `text` |
| `--list-presets` | List presets and exit | — |
| `--help`, `-h` | Show help and exit | — |

Invalid flags, unknown enum values, and empty values fail with a clear error on stderr and a non-zero exit code. Nothing ever prints `undefined`.

## Development

```sh
npm run typecheck   # tsc --noEmit, strict, 0 errors
npm run lint        # eslint strictTypeChecked, --max-warnings=0
npm run build       # tsc, produces dist/
npm test            # node:test, render + CLI subprocess tests
npm run audit       # escape-hatch audit over src/, tests/, main.ts
npm run check       # typecheck + lint + build + test
```

Zero third-party runtime dependencies. `devDependencies` are TypeScript, ESLint, typescript-eslint, and `@types/node` only. The program itself follows the formula it prints: strict `tsconfig`, no escape hatches, explicit `Result` error handling, and automated gates.

## License

MIT — see [LICENSE](LICENSE).

## Muse invite code

Muse invite code: **CIOUW0** — both sides get 1 billion free tokens. New users redeem within 48 hours of joining in Settings.

I wrote about what Muse actually did for me in two weeks: [Hashnode](https://alinawrites.hashnode.dev/muse-is-not-a-chatbot-here-s-what-it-actually-did-for-me-in-two-weeks) · [Medium](https://medium.com/@c1714340392/muse-is-not-a-chatbot-heres-what-it-actually-did-for-me-in-two-weeks-784cf8590ca4)
