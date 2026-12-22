import { test, expect } from "@playwright/test";

test("takes #token= off the address bar and shows the reset form", async ({
  page,
}) => {
  await page.goto("/recover-password#token=abc123");

  await expect(page.getByTestId("recover-form")).toBeVisible();
  await expect(page.getByTestId("recover-title")).toHaveText(
    "Reset Your Password",
  );
  await expect(page).toHaveURL(/\/recover-password$/);
  await expect(page.getByTestId("recover-valid-until")).toBeVisible();
});

test("still reads the token from the path", async ({ page }) => {
  await page.goto("/recover-password/abc123");

  await expect(page.getByTestId("recover-form")).toBeVisible();
});

test("tells at once that a link has expired and offers a new one", async ({
  page,
}) => {
  await page.goto("/recover-password#token=expired");

  await expect(page.getByTestId("recover-token-expired")).toBeVisible();
  await expect(page.getByTestId("recover-form")).toHaveCount(0);

  await page.getByTestId("recover-request-new").click();
  await expect(page).toHaveURL(/\/restore-password/);
});

test("tells that a link was already used", async ({ page }) => {
  await page.goto("/recover-password#token=used");

  await expect(page.getByTestId("recover-token-used")).toBeVisible();
});

test("shows a page without a token as an invalid link", async ({ page }) => {
  await page.goto("/recover-password");

  await expect(page.getByTestId("recover-token-missing")).toBeVisible();
});

test("uses invitation wording and the account for an invitation link", async ({
  page,
}) => {
  await page.goto("/recover-password#token=invite-1");

  await expect(page.getByTestId("recover-title")).toHaveText(
    "Set Your Password",
  );
  await expect(page.getByTestId("recover-account")).toHaveText("Account: demo");
  await expect(page.getByTestId("recover-submit")).toHaveText("Set Password");
});

test("checks the minimum length (8) and the confirmation before submitting", async ({
  page,
}) => {
  await page.goto("/recover-password#token=abc123");
  const confirm = page.getByTestId("confirmPassword").locator("input");

  await page.getByTestId("newPassword").locator("input").fill("1234567");
  await confirm.fill("1234567");
  await confirm.press("Enter");
  await expect(page.getByTestId("newPassword-error")).toHaveText(
    "Password must be at least 8 characters",
  );

  await page.getByTestId("newPassword").locator("input").fill("12345678");
  await confirm.fill("123456789");
  await confirm.press("Enter");
  await expect(page.getByTestId("confirmPassword-error")).toHaveText(
    "Passwords do not match",
  );
  await expect(page).toHaveURL(/\/recover-password$/);
});

test("goes to the login page with a notice once an invitation password is set", async ({
  page,
}) => {
  await page.goto("/recover-password#token=invite-1");
  const confirm = page.getByTestId("confirmPassword").locator("input");

  await page.getByTestId("newPassword").locator("input").fill("new-secret-1");
  await confirm.fill("new-secret-1");
  await confirm.press("Enter");

  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByTestId("login-notice")).toContainText(
    "Your password has been set.",
  );
});

test("shows a reset's notice at login, and not again after a reload", async ({
  page,
}) => {
  await page.goto("/recover-password#token=abc123");
  const confirm = page.getByTestId("confirmPassword").locator("input");

  await page.getByTestId("newPassword").locator("input").fill("new-secret-1");
  await confirm.fill("new-secret-1");
  await confirm.press("Enter");

  await expect(page.getByTestId("login-notice")).toContainText(
    "Your password has been changed.",
  );

  await page.reload();
  await expect(page.getByTestId("login-input")).toBeVisible();
  await expect(page.getByTestId("login-notice")).toHaveCount(0);
});
