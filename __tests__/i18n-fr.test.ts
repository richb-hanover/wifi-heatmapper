import { expect, it } from "vitest";
import { translator } from "@/lib/i18n/catalogs";

const t = translator("fr");

it("0 and 1 are singular in French", () => {
  expect([0, 1, 2].map((count) => t("ap.points", { count }))).toEqual([
    "0 point",
    "1 point",
    "2 points",
  ]);
});

it("writes decimals with a comma", () => {
  expect(
    t("server.speeds", {
      down: { value: 312.1, digits: 2 },
      up: { value: 80, digits: 2 },
    }),
  ).toBe("312,10 / 80,00\u00a0Mbps");
});

it("keeps the space before : ; ? ! on the line", () => {
  expect(t("comparison.endTitle")).toBe("Terminer la comparaison\u00a0?");
});
