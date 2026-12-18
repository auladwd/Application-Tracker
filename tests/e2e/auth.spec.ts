import { test, expect } from "@playwright/test";

test.describe("ApplyFlow Authentication & Core Flow", () => {
  test("redirects unauthenticated visitors from /dashboard to /login", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText("Sign in to ApplyFlow")).toBeVisible();
  });

  test("renders registration page with required inputs", async ({ page }) => {
    await page.goto("/register");
    await expect(page.getByText("Create your account")).toBeVisible();
    await expect(page.getByLabel("Full Name")).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
  });
});
