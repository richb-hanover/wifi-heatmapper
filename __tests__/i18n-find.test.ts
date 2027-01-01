import { describe, expect, it } from "vitest";
import { findTexts } from "../scripts/i18n-find.mjs";

const en = { "common.save": "Save" };
const texts = (source: string, file = "src/components/A.tsx", all = false) =>
  findTexts(file, source, en, all).map((found) => found.text);

describe("findTexts", () => {
  it("finds text between tags, with its line", () => {
    expect(
      findTexts(
        "src/A.tsx",
        "const a = (\n  <p>\n    Not\n    saved\n  </p>\n);",
        en,
      ),
    ).toEqual([{ line: 3, text: "Not saved" }]);
  });

  it("finds text in expressions between tags", () => {
    expect(
      texts('const a = <p>{on ? "on" : `${n} left`}{bad && "oops"}</p>;'),
    ).toEqual(["on", "${} left", "oops"]);
  });

  it("finds attributes people see or hear, not the others", () => {
    expect(
      texts(
        '<Button title="copy" aria-label="close" variant="outline" className="Flex row" data-testid="Save it" />;',
      ),
    ).toEqual(["copy", "close"]);
  });

  it("finds toasts and text kept in a variable", () => {
    expect(
      texts(
        'toast({ title: "failed", variant: "destructive" }); const a = "Not saved yet"; const b = "none yet";',
      ),
    ).toEqual(["failed", "Not saved yet", "none yet"]);
  });

  it("finds text inside a tag, in JSX and in a string", () => {
    expect(
      texts(
        'const a = <Link href="/x">Copy link</Link>; const b = "<link>Copy link</link>";',
      ),
    ).toEqual(["Copy link", "<link>Copy link</link>"]);
  });

  it("finds text in a callback inside JSX", () => {
    expect(
      texts(
        '<ul onClick={() => show("Copied it")}>{a.map(() => <li>One</li>)}</ul>;',
      ),
    ).toEqual(["Copied it", "One"]);
  });

  it("skips messages, but not text given to them", () => {
    expect(
      texts(
        '<p title={t("common.save")}>{t(`a.${b}`, { name: "Some name" })}</p>;',
      ),
    ).toEqual(["Some name"]);
  });

  it("skips logs, comparisons, classes, types, imports and units", () => {
    expect(
      texts(`"use client";
        import a from "Some module";
        type A = "Some type";
        logger.info("Some log"); console.error("Some log");
        if (e.key === "Enter") {}
        switch (a) { case "Some case": }
        const c = cn("Some class");
        const u = <p>50% (-70 dBm)</p>;`),
    ).toEqual([]);
  });

  it("finds error answers in server code; other text only with all", () => {
    const source =
      'jsonError(400, "no name"); const f = () => "Has too many options";';
    expect(texts(source, "src/lib/a.ts")).toEqual(["no name"]);
    expect(texts(source, "src/lib/a.ts", true)).toEqual([
      "no name",
      "Has too many options",
    ]);
  });

  it("refuses a file it can't read", () => {
    expect(() => texts("const = ;")).toThrow("src/components/A.tsx");
  });
});
