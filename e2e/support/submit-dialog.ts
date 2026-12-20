import { expect, Page } from '@playwright/test';

/**
 * The Interview "Submit Assessment?" dialog is a plain modal div (role="dialog", aria-modal, named by its heading), mounted for the
 * whole session. While closed it is laid out but painted at opacity 0 and `inert` (not focusable, not in the accessibility tree), so
 * Playwright's generic visibility checks do not separate "open" from "closed": a closed dialog is still "visible" to toBeVisible().
 * These helpers assert the real states.
 */
export const submitDialog = (page: Page) => page.getByRole('dialog', { name: 'Submit Assessment?' });

/** Open: named dialog is visible, not inert (so reachable by keyboard and assistive technology) and fully opaque. */
export async function expectSubmitDialogOpen(page: Page): Promise<void> {
  const dialog = submitDialog(page);
  await expect(dialog).toBeVisible();
  await expect(dialog).not.toHaveAttribute('inert', '');
  await expect(dialog).toHaveCSS('opacity', '1');
}

/** Closed: inert and invisible, and with it no longer a focus target. */
export async function expectSubmitDialogClosed(page: Page): Promise<void> {
  const card = page.locator('.isc-card');
  await expect(card).toHaveAttribute('inert', '');
  await expect(card).toHaveCSS('opacity', '0');
}

/**
 * The dialog's actions (Continue / Submit) are `inert` for the first SUBMIT_DIALOG_SETTLE_MS after it opens, so that the heading is
 * announced alone. Until that is released they cannot be focused or Tabbed to; wait for the state, never a fixed delay.
 */
export async function expectSubmitDialogActionsReady(page: Page): Promise<void> {
  await expectSubmitDialogOpen(page);
  await expect(submitDialog(page).locator('.isc-actions')).not.toHaveAttribute('inert', '');
}
