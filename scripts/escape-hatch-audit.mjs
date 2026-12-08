/**
 * Escape-hatch audit for src/, tests/, and main.ts.
 *
 * The plan requires 0 occurrences of: any, as any, as unknown as, the
 * non-null assertion (!), @ts-ignore, @ts-expect-error, eslint-disable,
 * TODO, and empty catch blocks.
 *
 * The formula text itself must name the banned tokens (that is the product:
 * it tells an agent to ban them), so string literal contents are stripped
 * before scanning. Only code is audited. Comments are stripped too.
 *
 * Exit 0 when nothing is found, exit 1 otherwise.
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));

const PATTERNS = [
  ["any", /\bany\b/g],
  ["as any", /\bas\s+any\b/g],
  ["as unknown as", /\bas\s+unknown\s+as\b/g],
  ["non-null assertion (!)", /!/g],
  ["@ts-ignore", /@ts-ignore/g],
  ["@ts-expect-error", /@ts-expect-error/g],
  ["eslint-disable", /eslint-disable/g],
  ["TODO", /\bTODO\b/g],
  ["empty catch", /catch\s*\([^)]*\)\s*\{\s*\}/g],
];

/**
 * Strip string literals and comments, keeping template interpolation code.
 * String and comment characters become spaces (newlines are kept so line
 * numbers in reports stay correct).
 */
function stripToCode(source) {
  const out = [];
  let i = 0;
  const n = source.length;
  while (i < n) {
    const ch = source[i];
    const next = i + 1 < n ? source[i + 1] : "";
    if (ch === "/" && next === "/") {
      while (i < n && source[i] !== "\n") {
        out.push(" ");
        i += 1;
      }
    } else if (ch === "/" && next === "*") {
      out.push(" ", " ");
      i += 2;
      while (i < n && (source[i] !== "*" || source[i + 1] !== "/")) {
        out.push(source[i] === "\n" ? "\n" : " ");
        i += 1;
      }
      if (i < n) {
        out.push(" ", " ");
        i += 2;
      }
    } else if (ch === "'" || ch === '"') {
      const quote = ch;
      out.push(" ");
      i += 1;
      while (i < n) {
        if (source[i] === "\\") {
          out.push(" ", " ");
          i += 2;
        } else if (source[i] === quote) {
          out.push(" ");
          i += 1;
          break;
        } else {
          out.push(source[i] === "\n" ? "\n" : " ");
          i += 1;
        }
      }
    } else if (ch === "`") {
      out.push(" ");
      i += 1;
      let depth = 0;
      while (i < n) {
        if (source[i] === "\\") {
          out.push(" ", " ");
          i += 2;
        } else if (source[i] === "`" && depth === 0) {
          out.push(" ");
          i += 1;
          break;
        } else if (source[i] === "$" && source[i + 1] === "{") {
          out.push(" ", " ");
          i += 2;
          depth += 1;
        } else if (source[i] === "{" && depth > 0) {
          out.push("{");
          depth += 1;
          i += 1;
        } else if (source[i] === "}" && depth > 0) {
          depth -= 1;
          out.push("}");
          i += 1;
        } else if (depth > 0) {
          out.push(source[i]);
          i += 1;
        } else {
          out.push(source[i] === "\n" ? "\n" : " ");
          i += 1;
        }
      }
    } else {
      out.push(ch);
      i += 1;
    }
  }
  return out.join("");
}

function collectTsFiles(dir, out) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      collectTsFiles(full, out);
    } else if (full.endsWith(".ts")) {
      out.push(full);
    }
  }
  return out;
}

function main() {
  const files = [
    join(repoRoot, "main.ts"),
    ...collectTsFiles(join(repoRoot, "src"), []),
    ...collectTsFiles(join(repoRoot, "tests"), []),
  ];
  let total = 0;
  for (const file of files) {
    const source = readFileSync(file, "utf8");
    const code = stripToCode(source);
    for (const [name, pattern] of PATTERNS) {
      const matches = code.match(pattern);
      const count = matches === null ? 0 : matches.length;
      if (count > 0) {
        total += count;
        console.log(`${file}: ${count} x ${name}`);
      }
    }
  }
  if (total === 0) {
    console.log(`Escape-hatch audit: 0 findings across ${files.length} files.`);
    return 0;
  }
  console.log(`Escape-hatch audit: ${total} findings.`);
  return 1;
}

process.exitCode = main();
