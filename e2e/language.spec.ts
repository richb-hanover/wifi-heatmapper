import { expect, test } from "./fixtures";

test("choosing French in Settings translates the app and lasts", async ({
  page,
  mock,
}) => {
  await page.goto("/#settings");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByTestId("language-picker").selectOption("fr");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.getByTestId("tab-settings")).toHaveText("Paramètres");

  await page.reload();
  await expect(page.getByTestId("language-picker")).toHaveValue("fr");

  // what the server says is translated too
  await mock.set({ wifi: "not-connected" });
  await page.getByTestId("tab-floorplan").click();
  await page
    .getByTestId("floorplan-canvas")
    .click({ position: { x: 200, y: 200 } });
  await expect(page.getByTestId("measurement-panel")).toContainText(
    "Le Wi-Fi n'est pas connecté.",
  );

  await page.goto("/#settings");
  await page.getByTestId("language-picker").selectOption("");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test.describe("with a French browser", () => {
  test.use({ locale: "fr-CA" });
  test("the app starts in French", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.getByTestId("tab-points")).toContainText(
      "Points de mesure",
    );
  });
});

test.describe("with a Chinese browser", () => {
  test.use({ locale: "zh-CN" });
  test("the app starts in Simplified Chinese", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
    await expect(page.getByTestId("tab-points")).toContainText("测量点");
  });
});
