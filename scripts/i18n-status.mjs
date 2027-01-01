/**
 * Keeps translations in step with the English.
 *
 *   npm run i18n:status [-- fr]          what is missing or out of date
 *   npm run i18n:record -- fr            after translating: what is new or was
 *                                        edited in fr.json fits today's English
 *   npm run i18n:record -- fr key...     these still fit, though the English
 *                                        changed ("all" for every language)
 *
 * locales/<code>.source.json remembers, for each translation, the English it
 * was made from (`en`) and a hash of the translation (`of`). If the English
 * is different now, the translation is out of date. If the translation is,
 * someone edited it and it is to be recorded again.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const locales = join(dirname(fileURLToPath(import.meta.url)), "..", "locales");

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hash = (message) =>
  createHash("sha256")
    .update(JSON.stringify(message))
    .digest("hex")
    .slice(0, 12);

/** What is to be done in one language, in the order of en.json. */
export function translationStatus(catalog, source, en) {
  const missing = [];
  const outdated = [];
  const unrecorded = [];
  for (const [key, now] of Object.entries(en)) {
    if (!Object.hasOwn(catalog, key)) {
      missing.push(key);
      continue;
    }
    const translation = catalog[key];
    const from = Object.hasOwn(source, key) ? source[key] : null;
    if (!from || from.of !== hash(translation)) unrecorded.push(key);
    else if (!same(from.en, now)) {
      outdated.push({ key, was: from.en, now, translation });
    }
  }
  return { missing, outdated, unrecorded };
}

/**
 * The new content of <code>.source.json: `keys`, or everything that is new
 * or was edited, now belongs to today's English.
 */
export function recordSources(catalog, source, en, keys) {
  const unknown = keys?.filter(
    (key) => !Object.hasOwn(catalog, key) || !Object.hasOwn(en, key),
  );
  if (unknown?.length) {
    throw new Error(`No translation to record: ${unknown.join(", ")}`);
  }
  const fits = new Set(
    keys ?? translationStatus(catalog, source, en).unrecorded,
  );
  return Object.fromEntries(
    Object.keys(en).flatMap((key) => {
      if (fits.has(key)) {
        return [[key, { en: en[key], of: hash(catalog[key]) }]];
      }
      return Object.hasOwn(source, key) && Object.hasOwn(catalog, key)
        ? [[key, source[key]]]
        : [];
    }),
  );
}

const read = (name) => JSON.parse(readFileSync(join(locales, name), "utf8"));
const readSource = (code) =>
  existsSync(join(locales, `${code}.source.json`))
    ? read(`${code}.source.json`)
    : {};

/** The languages with a translation, without English. */
export const languages = () =>
  readdirSync(locales)
    .filter((name) => /^[\w-]+\.json$/.test(name) && name !== "en.json")
    .map((name) => name.slice(0, -".json".length));

export const readStatus = (code) =>
  translationStatus(read(`${code}.json`), readSource(code), read("en.json"));

/** "2 missing, 1 out of date" */
export function summary({ missing, outdated, unrecorded }) {
  const parts = [
    missing.length && `${missing.length} missing`,
    outdated.length && `${outdated.length} out of date`,
    unrecorded.length && `${unrecorded.length} to record`,
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "up to date";
}

const show = (message) =>
  typeof message === "string" ? message : JSON.stringify(message);

function printStatus(code) {
  const status = readStatus(code);
  const en = read("en.json");
  const notes = read("en.notes.json");
  const note = (key) => {
    if (notes[key]) console.log(`    note: ${notes[key]}`);
  };
  console.log(`${code}: ${summary(status)}`);
  if (status.missing.length) console.log("\n  Missing (shown in English):");
  for (const key of status.missing) {
    console.log(`  ${key}\n    en:   ${show(en[key])}`);
    note(key);
  }
  if (status.outdated.length) {
    console.log("\n  Out of date (the English changed since):");
  }
  for (const { key, was, now, translation } of status.outdated) {
    console.log(`  ${key}\n    was:  ${show(was)}\n    now:  ${show(now)}`);
    console.log(`    ${`${code}:`.padEnd(5)} ${show(translation)}`);
    note(key);
  }
  if (status.unrecorded.length) {
    console.log(
      `\n  New or edited. If they fit the English, run: npm run i18n:record -- ${code}`,
    );
    for (const key of status.unrecorded) console.log(`  ${key}`);
  }
}

function record(code, keys) {
  const catalog = read(`${code}.json`);
  const before = readSource(code);
  const after = recordSources(catalog, before, read("en.json"), keys);
  writeFileSync(
    join(locales, `${code}.source.json`),
    `${JSON.stringify(after, null, 2)}\n`,
  );
  const changed = Object.keys(after).filter((k) => !same(after[k], before[k]));
  console.log(
    `${code}: ${changed.length} recorded; ${summary(readStatus(code))}`,
  );
}

function main([command, code, ...keys]) {
  const known = languages();
  const wanted = !code || code === "all" ? known : [code];
  const usage =
    "Use: i18n-status.mjs status [code] | record <code|all> [key...]";
  if (!["status", "record"].includes(command)) throw new Error(usage);
  if (code && code !== "all" && !known.includes(code)) {
    throw new Error(`No locales/${code}.json (there is ${known.join(", ")})`);
  }
  if (command === "status") return wanted.forEach(printStatus);
  if (!code) throw new Error(usage);
  const en = read("en.json");
  for (const one of wanted) {
    // "all": the languages that have a translation of it
    const has = read(`${one}.json`);
    const some = keys.filter((k) => code !== "all" || Object.hasOwn(has, k));
    const typo = keys.find((k) => !Object.hasOwn(en, k));
    if (typo) throw new Error(`"${typo}" is not in en.json`);
    if (!keys.length || some.length)
      record(one, keys.length ? some : undefined);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
