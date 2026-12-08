import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

const PATTERNS = [
  { name: "any", regex: /\bany\b/g },
  { name: "as any", regex: /\bas\s+any\b/g },
  { name: "as unknown as", regex: /\bas\s+unknown\s+as\b/g },
  { name: "non-null assertion (!)", regex: /[\w$)\]]!(?!=)/g },
  { name: "@ts-ignore", regex: /@ts-ignore/g },
  { name: "@ts-expect-error", regex: /@ts-expect-error/g },
  { name: "eslint-disable", regex: /eslint-disable/g },
  { name: "TODO", regex: /\bTODO\b/g },
  { name: "empty catch", regex: /catch\s*\([^)]*\)\s*\{\s*\}/g },
];

/**
 * Blank out string literals and comments, keeping newlines so line numbers
 * stay intact. Template literal `${...}` interpolation code is real code,
 * so it is kept and audited; only the literal text parts are blanked.
 */
function stripStringsAndComments(source) {
  const result = source.split("");
  const stack = [];
  let mode = "code";
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    const next = i + 1 < source.length ? source[i + 1] : "";
    if (mode === "line") {
      if (ch === "\n") {
        mode = "code";
      } else {
        result[i] = " ";
      }
      i += 1;
      continue;
    }
    if (mode === "block") {
      if (ch === "*" && next === "/") {
        result[i] = " ";
        result[i + 1] = " ";
        i += 2;
        mode = "code";
      } else {
        if (ch !== "\n") {
          result[i] = " ";
        }
        i += 1;
      }
      continue;
    }
    if (mode === "single" || mode === "double") {
      const quote = mode === "single" ? "'" : '"';
      if (ch === "\\") {
        result[i] = " ";
        if (i + 1 < source.length && source[i + 1] !== "\n") {
          result[i + 1] = " ";
        }
        i += 2;
        continue;
      }
      if (ch === quote) {
        result[i] = " ";
        mode = "code";
        i += 1;
        continue;
      }
      if (ch !== "\n") {
        result[i] = " ";
      }
      i += 1;
      continue;
    }
    if (mode === "template") {
      if (ch === "\\") {
        result[i] = " ";
        if (i + 1 < source.length && source[i + 1] !== "\n") {
          result[i + 1] = " ";
        }
        i += 2;
        continue;
      }
      if (ch === "`") {
        result[i] = " ";
        mode = "code";
        i += 1;
        continue;
      }
      if (ch === "$" && next === "{") {
        result[i] = " ";
        result[i + 1] = " ";
        stack.push({ braceDepth: 0 });
        mode = "code";
        i += 2;
        continue;
      }
      if (ch !== "\n") {
        result[i] = " ";
      }
      i += 1;
      continue;
    }
    if (ch === "/" && next === "/") {
      result[i] = " ";
      result[i + 1] = " ";
      mode = "line";
      i += 2;
      continue;
    }
    if (ch === "/" && next === "*") {
      result[i] = " ";
      result[i + 1] = " ";
      mode = "block";
      i += 2;
      continue;
    }
    if (ch === "'") {
      result[i] = " ";
      mode = "single";
      i += 1;
      continue;
    }
    if (ch === '"') {
      result[i] = " ";
      mode = "double";
      i += 1;
      continue;
    }
    if (ch === "`") {
      result[i] = " ";
      mode = "template";
      i += 1;
      continue;
    }
    if (ch === "{" && stack.length > 0) {
      stack[stack.length - 1].braceDepth += 1;
      i += 1;
      continue;
    }
    if (ch === "}" && stack.length > 0) {
      const top = stack[stack.length - 1];
      if (top.braceDepth === 0) {
        stack.pop();
        mode = "template";
      } else {
        top.braceDepth -= 1;
      }
      i += 1;
      continue;
    }
    i += 1;
  }
  return result.join("");
}

function collectTsFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith(".ts")) {
      files.push(full);
    }
  }
  return files;
}

function main() {
  const files = [];
  for (const root of [join(repoRoot, "main.ts"), join(repoRoot, "src"), join(repoRoot, "tests")]) {
    if (statSync(root).isFile()) {
      files.push(root);
    } else {
      files.push(...collectTsFiles(root));
    }
  }
  let total = 0;
  for (const file of files) {
    const source = readFileSync(file, "utf8");
    const stripped = stripStringsAndComments(source);
    for (const pattern of PATTERNS) {
      const matches = stripped.match(pattern.regex);
      const count = matches === null ? 0 : matches.length;
      if (count > 0) {
        total += count;
        console.log(`${relative(repoRoot, file)}: ${count} x ${pattern.name}`);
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
