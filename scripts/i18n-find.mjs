/**
 * Finds text in the source code that should be in locales/en.json.
 *
 *   npm run i18n:find                              all of src/
 *   npm run i18n:find -- src/components/New.tsx    only these files
 *   npm run i18n:find -- --all                     also guess in server code
 *
 * It parses the code and looks at where each text is used:
 *
 * - everywhere: text between JSX tags, attributes people see or hear (title,
 *   aria-label...), toasts, error answers;
 * - in browser code (.tsx, src/hooks, "use client") also any other text that
 *   reads like words, such as `const label = "Not saved yet"`.
 *
 * Logs, comparisons, class names and types are skipped. What is left but is
 * right as it is goes in locales/en.ignore.json, under its file ("*" for any
 * file), with the reason. This is a
 * search, not a proof: in server code, a text that takes a detour through a
 * variable is only found with --all, among much that is fine. Not searched: src/mcp (English only), test helpers
 * and the desktop shell.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseSync } from "vite";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const SKIPPED_FILES =
  /^src\/(mcp|app\/api\/e2e|app\/webGL)\/|\.d\.ts$|wifiScanner-mock\.ts$/;

const SEEN_ATTRIBUTES =
  /^(title|alt|placeholder|label|description|hint|text|message|heading|content|aria-(label|description|placeholder|roledescription|valuetext))$/;
const SEEN_PROPERTIES =
  /^(title|description|label|placeholder|hint|heading|message|error|warning)$/;
const SEEN_CALLS = /^(jsonError|toast|alert|confirm|prompt)$/;

const MESSAGE_CALLS = /^(t|say|english|pageT\(\))$/;

const HIDDEN_ATTRIBUTES = /class(Name)?$|^(style|id|key|href|src|data-.*)$/i;
const HIDDEN_CALLS =
  /^(cn|cva|clsx|getLogger|require|console\.\w+|(\w+\.)*logger\.\w+|.*\.(includes|startsWith|endsWith|indexOf|split|has|get|set|getItem|setItem|querySelector|getElementById|addEventListener|removeEventListener))$/;
/** Operators whose result is a piece of text; others compare. */
const TEXT_OPERATORS = new Set(["+", "||", "&&", "??"]);

/** Numbers with a unit are the same in every language. */
const UNITS = /\b(dBm?|[KMG]?bps|[KMG]?B|[KMG]?Hz|ms|px)\b/g;
/** Has a word, and is not a name in code such as "tcpDownload". */
const isText = (text) =>
  /\p{L}{2}/u.test(text.replace(/\$\{\}/g, " ").replace(UNITS, "")) &&
  !/^\p{Ll}+(\p{Lu}\p{Ll}*)+$/u.test(text);
/** "Save", "Not saved yet", "none yet"; not "h-7 w-7", "GET" or "tab.points" */
const readsLikeWords = (text) => {
  const words = text.replace(/<\/?\w+>/g, ""); // "<link>Copy link</link>"
  return (
    /^\p{Lu}\p{Ll}+([ ,.:;!?'’…]|$)/u.test(words) ||
    /^\p{Ll}+([ ,'’]+\p{Ll}+)+[.!?…]?$/u.test(words)
  );
};

/** The text of a node as en.ignore.json has it; ${...} becomes "${}". */
function textOf(node) {
  if (node.type === "JSXText") return node.value.replace(/\s+/g, " ").trim();
  if (node.type === "Literal" && typeof node.value === "string") {
    return node.value.trim();
  }
  if (node.type === "TemplateLiteral") {
    return node.quasis
      .map((q) => q.value.cooked ?? "")
      .join("${}")
      .trim();
  }
  return null;
}

const nameOf = (key) => String(key.name ?? key.value ?? "");
const attributeOf = (node) =>
  node.name.type === "JSXNamespacedName" ? "" : node.name.name;

/** Only text that reads like words counts, and only in browser code. */
const UNSURE = "unsure";

/**
 * Whether people see what `child` of `node` produces: true, false, UNSURE, or
 * null if that depends on what is around the node.
 */
function visibility(node, child, source) {
  switch (node.type) {
    case "JSXElement":
    case "JSXFragment":
      return child.type === "JSXOpeningElement" ? UNSURE : true;
    case "JSXAttribute": {
      const name = attributeOf(node);
      if (HIDDEN_ATTRIBUTES.test(name)) return false;
      return SEEN_ATTRIBUTES.test(name) ? true : UNSURE;
    }
    case "Property":
      if (child === node.key) return false;
      return SEEN_PROPERTIES.test(nameOf(node.key)) ? true : UNSURE;
    case "CallExpression": {
      if (child === node.callee) return null;
      const name = source.slice(node.callee.start, node.callee.end);
      if (HIDDEN_CALLS.test(name.replace(/[?\s]/g, ""))) return false;
      // Whether the key exists is for check-i18n.mjs
      if (MESSAGE_CALLS.test(name) && child === node.arguments[0]) return false;
      return SEEN_CALLS.test(name) ? true : UNSURE;
    }
    case "BinaryExpression":
    case "LogicalExpression":
      return TEXT_OPERATORS.has(node.operator) ? null : false;
    case "ConditionalExpression":
    case "IfStatement":
      return child === node.test ? false : null;
    case "SwitchCase":
      return child === node.test ? false : null;
    case "MemberExpression":
      return child === node.property ? false : null;
    case "AssignmentExpression": {
      const name = source.slice(node.left.start, node.left.end);
      return /\.(displayName|name|font|className)$/.test(name) ? false : null;
    }
    case "ImportDeclaration":
    case "ImportExpression":
    case "ExportNamedDeclaration":
      return child === node.source ? false : null;
    case "ExportAllDeclaration":
      return false;
    default:
      return node.type.startsWith("TS") &&
        !/^TS(As|Satisfies|NonNull)/.test(node.type)
        ? false
        : null;
  }
}

const isBrowserCode = (file, source) =>
  file.endsWith(".tsx") ||
  file.startsWith("src/hooks/") ||
  /^\s*(\/\*[\s\S]*?\*\/\s*)?["']use client["']/.test(source);

/**
 * Texts in one file that are not in en.json: [{ line, text }]. `all`: search
 * server code as closely as browser code.
 */
export function findTexts(file, source, en, all = false) {
  const { program, errors } = parseSync(file, source);
  if (errors.length) throw new Error(`${file}: ${errors[0].message}`);
  const browser = all || isBrowserCode(file, source);
  const found = [];

  const visit = (node, seen) => {
    if (node.type === "ExpressionStatement" && node.directive) return;
    const text = textOf(node);
    if (text !== null && !Object.hasOwn(en, text)) {
      const wanted =
        isText(text) &&
        (seen === true || (seen === UNSURE && browser && readsLikeWords(text)));
      if (wanted) {
        // JSX text starts at the line break before it
        const lead = node.type === "JSXText" ? node.value.search(/\S/) : 0;
        const line = source.slice(0, node.start + lead).split("\n").length;
        found.push({ line, text });
      }
    }
    for (const value of Object.values(node)) {
      for (const child of Array.isArray(value) ? value : [value]) {
        if (typeof child?.type !== "string") continue;
        const here = visibility(node, child, source);
        visit(child, here ?? (/Function/.test(node.type) ? UNSURE : seen));
      }
    }
  };
  visit(program, UNSURE);
  return found.sort((a, b) => a.line - b.line);
}

/** English text -> its key, to point at a message that is there already. */
const keysByText = (en) =>
  new Map(
    Object.entries(en)
      .filter(([, message]) => typeof message === "string")
      .map(([key, message]) => [message, key]),
  );

const readJson = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));
const slashes = (path) => path.replaceAll("\\", "/");

const sourceFiles = () =>
  readdirSync(join(root, "src"), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && /\.tsx?$/.test(e.name))
    .map((e) => slashes(relative(root, join(e.parentPath, e.name))))
    .filter((file) => !SKIPPED_FILES.test(file))
    .sort();

function main(args) {
  const en = readJson("locales/en.json");
  const ignored = readJson("locales/en.ignore.json");
  const keys = keysByText(en);
  const all = args.includes("--all");
  const paths = args.filter((arg) => arg !== "--all");
  const files = paths.length
    ? paths.map((file) => slashes(relative(root, resolve(file))))
    : sourceFiles();
  const used = new Set();
  /** Is it in en.ignore.json, for this file or for all? */
  const isIgnored = (file, text) => {
    const place = [file, "*"].find(
      (p) => Object.hasOwn(ignored, p) && Object.hasOwn(ignored[p], text),
    );
    if (place) used.add(`${place}: ${text}`);
    return place !== undefined;
  };
  let count = 0;
  for (const file of files) {
    const source = readFileSync(join(root, file), "utf8");
    for (const { line, text } of findTexts(file, source, en, all)) {
      if (isIgnored(file, text)) continue;
      count++;
      const key = keys.get(text);
      const hint = key ? ` (en.json has it: "${key}")` : "";
      console.log(`${file}:${line}: ${JSON.stringify(text)}${hint}`);
    }
  }
  if (!paths.length) {
    for (const [place, texts] of Object.entries(ignored)) {
      for (const text of Object.keys(texts)) {
        if (used.has(`${place}: ${text}`)) continue;
        console.log(
          `locales/en.ignore.json: ${JSON.stringify(text)} (${place}) is not in the code any more; remove it`,
        );
      }
    }
  }
  if (count === 0) {
    console.log("Found no text that should be in locales/en.json.");
    return;
  }
  console.log(
    `\n${count} text(s) not taken from locales/en.json. Add each one there and use t(),\nor, if it is right as it is, list it in locales/en.ignore.json.`,
  );
  process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main(process.argv.slice(2));
}
