import { test, expect, type Page } from "@playwright/test";
import { login } from "./utils";

test("changes the password from the account menu", async ({ page }) => {
  await login(page);
  await page.getByTestId("account-menu-button").click();
  await page.getByTestId("change-password-menu-item").click();
  await expect(page).toHaveURL(/\/change-password/);

  const current = page.getByTestId("currentPassword");
  const confirm = page.getByTestId("confirmPassword");

  // Showing the password is no leaving the field - Tab is
  await current.locator("input").focus();
  await current.locator(".p-password-toggle-mask-icon").click();
  await expect(page.getByTestId("currentPassword-error")).toHaveCount(0);
  await current.locator("input").press("Tab");
  await expect(page.getByTestId("currentPassword-error")).toBeVisible();

  await current.locator("input").fill("old-secret");
  await page.getByTestId("newPassword").locator("input").fill("new-secret");
  await confirm.locator("input").fill("other");
  await confirm.locator("input").press("Enter");
  await expect(page.getByTestId("confirmPassword-error")).toHaveText(
    "Passwords do not match",
  );

  await confirm.locator("input").fill("new-secret");
  await confirm.locator("input").press("Enter");
  await expect(page.getByTestId("confirmPassword-error")).toHaveCount(0);
  await expect(current.locator("input")).toHaveValue("");
});

async function openChangePassword(page: Page) {
  await login(page);
  await page.getByTestId("account-menu-button").click();
  await page.getByTestId("change-password-menu-item").click();
  await expect(page).toHaveURL(/\/change-password/);
}

async function fillChangePassword(
  page: Page,
  current: string,
  next: string,
): Promise<void> {
  await page.getByTestId("currentPassword").locator("input").fill(current);
  await page.getByTestId("newPassword").locator("input").fill(next);
  const confirm = page.getByTestId("confirmPassword").locator("input");
  await confirm.fill(next);
  await confirm.press("Enter");
}

test("shows the server's error for a wrong current password under its field", async ({
  page,
}) => {
  await openChangePassword(page);

  await fillChangePassword(page, "wrong", "new-secret");

  await expect(page.getByTestId("currentPassword-error")).toHaveText(
    "The current password is incorrect",
  );
  await expect(page.getByTestId("change-password-success")).toHaveCount(0);
});

test("confirms the change with a message and a toast only once the service accepted it", async ({
  page,
}) => {
  await openChangePassword(page);

  await fillChangePassword(page, "old-secret", "new-secret");

  await expect(page.getByTestId("change-password-success")).toBeVisible();
  await expect(
    page.getByText("Your password has been changed successfully", {
      exact: true,
    }),
  ).toBeVisible();
});

test("asks for the minimum the host configured (8 characters)", async ({
  page,
}) => {
  await openChangePassword(page);

  await fillChangePassword(page, "old-secret", "1234567");

  await expect(page.getByTestId("newPassword-error")).toHaveText(
    "Password must be at least 8 characters",
  );
  await expect(page.getByTestId("change-password-success")).toHaveCount(0);
});
