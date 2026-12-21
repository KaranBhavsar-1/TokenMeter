import { expect, test } from "@playwright/test";

test("homepage navigation opens the manual workload analyzer", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: /Stop overpaying for AI/i })
  ).toBeVisible();

  const analyzeLink = page.getByRole("link", {
    name: "Analyze my AI costs",
    exact: false,
  });

  await expect(analyzeLink).toHaveAttribute("href", "/analyze");
  await analyzeLink.click();

  await page.waitForURL("**/analyze", { timeout: 15_000 });
  await expect(page.getByLabel("Current provider")).toBeVisible();
  await expect(page.getByLabel("Current model")).toBeVisible();
});

test("a manually entered workload can be optimized without AI intake", async ({ page }) => {
  await page.goto("/analyze");

  await expect(page.getByLabel("Current provider")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL(/\/results$/, { timeout: 45_000 });
  await expect(
    page.getByRole("heading", { name: "Your AI workload results" })
  ).toBeVisible({ timeout: 30_000 });
  await expect(
    page.getByRole("heading", { name: "Workload recommendations" })
  ).toBeVisible();
});

test("analyzer form controls have accessible labels", async ({ page }) => {
  await page.goto("/analyze");

  const unlabeledControls = await page
    .locator('input:not([type="hidden"]), select, textarea')
    .evaluateAll((elements) => {
      return elements
        .filter((element) => {
          const control = element as HTMLInputElement;
          const hasExplicitLabel =
            Boolean(control.id) &&
            Array.from(document.querySelectorAll("label")).some(
              (label) => label.htmlFor === control.id
            );
          const hasWrappingLabel = Boolean(control.closest("label"));
          const hasAriaLabel = Boolean(
            control.getAttribute("aria-label") ||
            control.getAttribute("aria-labelledby")
          );
          return !hasExplicitLabel && !hasWrappingLabel && !hasAriaLabel;
        })
        .map((element) => element.outerHTML);
    });

  expect(unlabeledControls).toEqual([]);
});

test("homepage remains usable at a narrow mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");

  await expect(
    page.getByRole("link", { name: /Get started/i })
  ).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
  }));

  expect(dimensions.documentWidth).toBeLessThanOrEqual(
    dimensions.viewportWidth + 1
  );
});
