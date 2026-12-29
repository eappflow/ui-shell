import { test, expect } from "@playwright/test";
import { login } from "./utils";

test("the dialog's backdrop follows the AI panel's slide", async ({ page }) => {
  await login(page);
  await page.getByTestId("edit-contact-button").click();
  const dialog = page.getByTestId("edit-contact-dialog");
  await expect(dialog).toBeVisible();
  const dialogWidth = await dialog.evaluate((el) => el.offsetWidth);

  // The backdrop covers the header's button, so click it from the page
  const widths = await page.evaluate(async () => {
    const mask = document.querySelector<HTMLElement>(".p-dialog-mask")!;
    const start = mask.offsetWidth;
    document
      .querySelector<HTMLElement>('[data-testid="ai-chat-button"]')!
      .click();
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    const transitions = mask
      .getAnimations()
      .filter((a) => a instanceof CSSTransition);
    await Promise.all(transitions.map((a) => a.finished));
    const aside = document.querySelector('[data-testid="app-aside"]')!;
    return {
      eased: transitions.length > 0,
      start,
      end: mask.offsetWidth,
      room: window.innerWidth - (aside as HTMLElement).offsetWidth,
    };
  });

  expect(widths.eased).toBe(true);
  expect(widths.end).toBeLessThan(widths.start);
  expect(widths.end).toBe(widths.room);
  expect(await dialog.evaluate((el) => el.offsetWidth)).toBe(dialogWidth);
});
