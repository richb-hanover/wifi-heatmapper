import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import { PUT } from "@/app/api/language/route";

const put = (body: unknown) =>
  PUT(
    new NextRequest("http://localhost/api/language", {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  );

it("remembers a language in a lasting cookie", async () => {
  const response = await put({ locale: "en" });
  expect(response.status).toBe(200);
  const cookie = response.headers.get("set-cookie") ?? "";
  expect(cookie).toContain("wifi-heatmapper-locale=en");
  expect(cookie).toContain(`Max-Age=${400 * 24 * 60 * 60}`);
});

it("null forgets it, so the system's language counts again", async () => {
  const response = await put({ locale: null });
  expect(response.headers.get("set-cookie")).toMatch(
    /wifi-heatmapper-locale=;.*(Expires=Thu, 01 Jan 1970|Max-Age=0)/,
  );
});

it("refuses a language the app doesn't have", async () => {
  expect((await put({ locale: "xx" })).status).toBe(400);
  expect((await put({})).status).toBe(400);
});
