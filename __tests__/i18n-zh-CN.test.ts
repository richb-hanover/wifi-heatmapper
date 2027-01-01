import { expect, it } from "vitest";
import { LOCALES, translator } from "@/lib/i18n/catalogs";
import { matchLocale } from "@/lib/i18n/locale";
import { pointNames } from "@/lib/survey-findings";
import type { SurveyPoint } from "@/lib/types";

const t = translator("zh-CN");

it("has one form for every number", () => {
  expect([0, 1, 2].map((count) => t("ap.points", { count }))).toEqual([
    "0 个点",
    "1 个点",
    "2 个点",
  ]);
});

it("separates names with a Chinese comma", () => {
  const points = ["客厅", "卧室"].map((label) => ({ label }) as SurveyPoint);
  expect(pointNames(points, t)).toBe("客厅、卧室");
  expect(pointNames(points)).toBe("客厅, 卧室");
});

it("is for Simplified Chinese systems only", () => {
  expect(matchLocale("zh-Hans-CN", LOCALES)).toBe("zh-CN");
  expect(matchLocale("zh-TW", LOCALES)).toBeNull();
});
