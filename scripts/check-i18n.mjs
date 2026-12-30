/**
 * Checks the app's translations (part of `npm run check`):
 *
 * - each locales/<code>.json has only keys of en.json, with the same
 *   {placeholders} and <tags>, and the plural forms its language needs;
 * - every key the code asks for exists, and every message is used;
 * - each language is registered in the app and in the desktop shell.
 *
 * A message that is missing or out of date is only counted: it shows in
 * English, or as it was, until someone translates it (i18n-status.mjs).
 *
 *   node scripts/check-i18n.mjs
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { languages, readStatus, summary } from "./i18n-status.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const formsOf = (message) =>
  typeof message === "string" ? { "": message } : message;
const tokens = (text, pattern) => [...new Set(text.match(pattern) ?? [])];

/** What is wrong with one language's messages, compared with English. */
export function checkCatalog(locale, catalog, en) {
  const problems = [];
  const say = (text) => problems.push(`${locale}.json: ${text}`);
  const needed = new Intl.PluralRules(locale).resolvedOptions()
    .pluralCategories;
  for (const key of Object.keys(catalog)) {
    if (!Object.hasOwn(en, key)) say(`"${key}" is not in en.json`);
  }
  for (const [key, english] of Object.entries(en)) {
    if (!Object.hasOwn(catalog, key)) continue; // shows in English
    const message = catalog[key];
    const isPlural = typeof english !== "string";
    if (isPlural !== (typeof message !== "string")) {
      say(`"${key}" must ${isPlural ? "" : "not "}have plural forms`);
      continue;
    }
    const forms = Object.keys(message);
    if (isPlural) {
      const missing = needed.filter((form) => !forms.includes(form));
      const extra = forms.filter((form) => !needed.includes(form));
      if (missing.length) say(`"${key}" needs plural ${missing.join(", ")}`);
      if (extra.length) say(`"${key}" has unused plural ${extra.join(", ")}`);
    }
    const model = isPlural ? english.other : english;
    for (const [form, text] of Object.entries(formsOf(message))) {
      const where = form ? `"${key}" (${form})` : `"${key}"`;
      if (typeof text !== "string" || !text.trim()) {
        say(`${where} is empty`);
        continue;
      }
      for (const pattern of [/\{\w+\}/g, /<\/?\w+>/g]) {
        const want = tokens(model, pattern);
        const have = tokens(text, pattern);
        // "one point" may leave the number out
        const lost = want.filter(
          (t) => !have.includes(t) && !(isPlural && t === "{count}"),
        );
        const added = have.filter((t) => !want.includes(t));
        if (lost.length) say(`${where} lacks ${lost.join(" ")}`);
        if (added.length) say(`${where} has unknown ${added.join(" ")}`);
      }
    }
  }
  return problems;
}

/** The argument list that starts at `from`, up to its closing bracket. */
function firstArgument(source, from) {
  let depth = 0;
  let quote = "";
  for (let i = from; i < source.length; i++) {
    const c = source[i];
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = "";
    } else if (c === '"' || c === "'" || c === "`") quote = c;
    else if ("([{".includes(c)) depth++;
    else if (")]}".includes(c) && depth-- === 0) return source.slice(from, i);
    else if (c === "," && depth === 0) return source.slice(from, i);
  }
  return source.slice(from);
}

/** `a.${x}.b` as a pattern for the keys it can make. */
const templatePattern = (template) =>
  new RegExp(
    `^${template
      .split(/\$\{[^}]*\}/)
      .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("[\\w.]+")}$`,
  );

/** Keys the code asks for that English doesn't have. files: {path: source} */
export function checkCalls(files, en) {
  const problems = [];
  const keys = Object.keys(en);
  for (const [file, source] of Object.entries(files)) {
    const report = (index, key) => {
      const line = source.slice(0, index).split("\n").length;
      problems.push(`${file}:${line}: no message "${key}"`);
    };
    const args = [
      ...[...source.matchAll(/(?<![\w.])(?:t|say|english|pageT\(\))\(/g)].map(
        (m) => ({
          at: m.index,
          text: firstArgument(source, m.index + m[0].length),
        }),
      ),
      ...[...source.matchAll(/<T\s[^>]*?\bk=("[^"]*"|\{)/g)].map((m) => ({
        at: m.index,
        text:
          m[1] === "{" ? firstArgument(source, m.index + m[0].length) : m[1],
      })),
    ];
    for (const { at, text } of args) {
      // in `on ? "a" : "b"` only what can be the result counts
      const results = text.replace(/^[^?]*\?(?!\?)/, "");
      for (const [, key] of results.matchAll(/"([^"]+)"/g)) {
        if (!Object.hasOwn(en, key)) report(at, key);
      }
      for (const [, template] of results.matchAll(/`([^`]+)`/g)) {
        const pattern = templatePattern(template);
        if (!keys.some((key) => pattern.test(key))) report(at, template);
      }
    }
  }
  return problems;
}

/** Messages nothing in the code mentions. */
function checkUnused(files, en) {
  const source = Object.values(files).join("\n");
  const named = new Set(source.match(/(?<=")[\w.]+(?=")/g));
  const patterns = [...source.matchAll(/`(\w+\.[^`\s]*\$\{[^`]*)`/g)].map(
    ([, template]) => templatePattern(template),
  );
  return Object.keys(en)
    .filter((key) => !named.has(key) && !patterns.some((p) => p.test(key)))
    .map((key) => `en.json: nothing uses "${key}"`);
}

const read = (path) => readFileSync(join(root, path), "utf8");
const readJson = (path) => JSON.parse(read(path));

function sources(dir) {
  return Object.fromEntries(
    readdirSync(join(root, dir), { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && /\.tsx?$/.test(e.name))
      .map((e) => relative(root, join(e.parentPath, e.name)))
      .map((path) => [path.replaceAll("\\", "/"), read(path)]),
  );
}

/** The desktop shell's keys, which it writes without "desktop.". */
function desktopSource() {
  const text =
    read("desktop/src-tauri/src/main.rs") + read("desktop/launcher/index.html");
  const calls = [...text.matchAll(/\bt\("([\w.]+)"/g)].map((m) => m[1]);
  const exits = ["wasStopped", "exited"].flatMap((k) => [k, `${k}Output`]);
  return [...calls, ...exits].map((k) => `t("desktop.${k}")`).join("\n");
}

export function checkRepo() {
  const en = readJson("locales/en.json");
  const notes = readJson("locales/en.notes.json");
  const files = {
    ...sources("src"),
    "desktop (menu, launcher)": desktopSource(),
  };
  const codes = languages();
  const catalogs = files["src/lib/i18n/catalogs.ts"];
  const shell = read("desktop/src-tauri/src/i18n.rs");
  return [
    ...["en", ...codes].flatMap((code) => [
      ...checkCatalog(code, readJson(`locales/${code}.json`), en),
      ...(catalogs.includes(`locales/${code}.json"`)
        ? []
        : [`${code}.json is not in src/lib/i18n/catalogs.ts`]),
      ...(shell.includes(`locales/${code}.json"`)
        ? []
        : [`${code}.json is not in desktop/src-tauri/src/i18n.rs`]),
    ]),
    ...Object.keys(notes)
      .filter((key) => !Object.hasOwn(en, key))
      .map((key) => `en.notes.json: "${key}" is not in en.json`),
    ...checkCalls(files, en),
    ...checkUnused(files, en),
  ];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const problems = checkRepo();
  for (const problem of problems) console.error(problem);
  if (problems.length) {
    console.error(`\n${problems.length} problem(s) in the translations.`);
    process.exit(1);
  }
  console.log("The translations fit the app.");
  for (const code of languages()) {
    console.log(`  ${code}: ${summary(readStatus(code))}`);
  }
}
