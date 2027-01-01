import { describe, expect, it } from "vitest";
import { checkCatalog, checkCalls, checkRepo } from "../scripts/check-i18n.mjs";

const en = {
  hello: "Hello {name}",
  link: "Read <a>this</a>",
  points: { one: "{count} point", other: "{count} points" },
};
const good = {
  hello: "Bonjour {name}",
  link: "Lisez <a>ceci</a>",
  points: {
    one: "{count} point",
    many: "{count} de points",
    other: "{count} points",
  },
};
const problems = (change: object) =>
  checkCatalog("fr", { ...good, ...change }, en).join("\n");

describe("checkCatalog", () => {
  it("accepts a complete translation", () => {
    expect(problems({})).toBe("");
  });

  it("lets a message be missing: it shows in English", () => {
    const { hello: _, ...rest } = good;
    expect(checkCatalog("fr", rest, en)).toEqual([]);
  });

  it("finds keys English doesn't have", () => {
    expect(problems({ bye: "Salut" })).toContain('"bye" is not in en.json');
  });

  it("finds changed placeholders and markup", () => {
    expect(problems({ hello: "Bonjour {nom}" })).toMatch(/hello.*\{name\}/);
    expect(problems({ link: "Lisez <a>ceci" })).toMatch(/link.*<\/a>/);
    expect(problems({ hello: "Bonjour {name} {name}" })).toBe("");
  });

  it("wants every plural form the language has, and no other", () => {
    expect(
      problems({ points: { one: "{count} point", other: "{count} points" } }),
    ).toMatch(/points.*many/);
    expect(problems({ points: { ...good.points, few: "{count}" } })).toMatch(
      /points.*few/,
    );
    expect(problems({ points: "{count} points" })).toMatch(/points.*plural/);
  });

  it("lets a plural form leave the number out, but nothing else", () => {
    expect(problems({ points: { ...good.points, one: "un point" } })).toBe("");
  });

  it("finds empty text", () => {
    expect(problems({ hello: " " })).toMatch(/hello.*empty/);
  });
});

describe("checkCalls", () => {
  const calls = (source: string) => checkCalls({ "a.tsx": source }, en);
  it("finds undefined keys in every way a key is written", () => {
    expect(calls('t("hello"); say("points", {}); <T k="link" />')).toEqual([]);
    expect(calls('t("helo")').join()).toContain('a.tsx:1: no message "helo"');
    expect(calls('\n<T k="lnk" />').join()).toContain("a.tsx:2");
    expect(calls('t(on ? "hello" : "bye")').join()).toContain('"bye"');
    expect(calls("t(`nope.${x}`)").join()).toContain("nope.");
  });
  it("is not confused by other calls", () => {
    expect(calls('format("x"); split(","); at("y")')).toEqual([]);
  });
});

it("this repository passes", () => {
  expect(checkRepo()).toEqual([]);
});
