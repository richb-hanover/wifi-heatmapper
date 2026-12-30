import { describe, expect, it } from "vitest";
import { recordSources, translationStatus } from "../scripts/i18n-status.mjs";

const en = {
  save: "Save",
  hello: "Hello {name}",
  points: { one: "{count} point", other: "{count} points" },
};
const fr = {
  save: "Enregistrer",
  hello: "Bonjour {name}",
  points: { one: "{count} point", other: "{count} points" },
};
const recorded = recordSources(fr, {}, en);
const keys = (status: ReturnType<typeof translationStatus>) => ({
  missing: status.missing,
  outdated: status.outdated.map((o) => o.key),
  unrecorded: status.unrecorded,
});
const none = { missing: [], outdated: [], unrecorded: [] };

describe("translationStatus", () => {
  it("has nothing to say about a translation of today's English", () => {
    expect(keys(translationStatus(fr, recorded, en))).toEqual(none);
  });

  it("finds a new English message", () => {
    const status = translationStatus(fr, recorded, { ...en, open: "Open" });
    expect(keys(status)).toEqual({ ...none, missing: ["open"] });
  });

  it("finds reworded English, with the text it was translated from", () => {
    const now = { ...en, save: "Save the survey" };
    expect(translationStatus(fr, recorded, now).outdated).toEqual([
      {
        key: "save",
        was: "Save",
        now: "Save the survey",
        translation: "Enregistrer",
      },
    ]);
  });

  it("finds one reworded plural form", () => {
    const points = { one: "{count} spot", other: "{count} points" };
    expect(
      keys(translationStatus(fr, recorded, { ...en, points })).outdated,
    ).toEqual(["points"]);
  });

  it("asks to record a translation that is new or was edited", () => {
    const { save: _, ...older } = recorded;
    expect(keys(translationStatus(fr, older, en)).unrecorded).toEqual(["save"]);
    const edited = { ...fr, save: "Sauvegarder" };
    expect(keys(translationStatus(edited, recorded, en)).unrecorded).toEqual([
      "save",
    ]);
  });
});

describe("recordSources", () => {
  const now = { ...en, save: "Save the survey", hello: "Hi {name}" };

  it("records what was edited, and leaves what is out of date", () => {
    const edited = { ...fr, save: "Enregistrer le relevé" };
    const next = recordSources(edited, recorded, now);
    expect(keys(translationStatus(edited, next, now))).toEqual({
      ...none,
      outdated: ["hello"],
    });
  });

  it("marks a named message as still right (the English had a typo)", () => {
    const next = recordSources(fr, recorded, now, ["hello"]);
    expect(keys(translationStatus(fr, next, now)).outdated).toEqual(["save"]);
  });

  it("forgets messages that are gone, in the order of en.json", () => {
    const { save: _, ...without } = en;
    expect(Object.keys(recordSources(fr, recorded, without))).toEqual([
      "hello",
      "points",
    ]);
  });

  it("refuses a key that has no translation", () => {
    expect(() => recordSources(fr, recorded, en, ["nope"])).toThrow("nope");
  });
});
