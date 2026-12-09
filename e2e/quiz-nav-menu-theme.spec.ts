import { test, expect } from '@playwright/test';

/**
 * The navigation disclosure's theme entry names the mode it switches TO: moon + "Dark Mode" in the light theme, sun + "Light Mode" in the dark
 * theme. It shares ThemeService with the header toggle, so both stay in sync, and the choice survives a reload.
 */
test.describe('Quiz Selection menu — theme entry', () => {
  const themeItem = (page: import('@playwright/test').Page) => page.locator('.qd-menu__item').last();
  const open = async (page: import('@playwright/test').Page) => {
    await page.locator('.qd-menu__trigger').click();
    await expect(page.locator('.qd-menu__trigger')).toHaveAttribute('aria-expanded', 'true');
  };

  test.beforeEach(async ({ page }) => {
    // Start light, but only when nothing is saved yet, so a reload keeps the saved choice.
    await page.addInitScript(() => {
      if (!localStorage.getItem('quiz-app-theme')) localStorage.setItem('quiz-app-theme', 'light');
    });
    await page.goto('/quiz');
    await page.locator('.qd-menu__trigger').waitFor({ state: 'visible', timeout: 30_000 });
  });

  test('light: moon + "Dark Mode"; selecting it switches once, updates label and icon, and survives a reload', async ({ page }) => {
    await open(page);
    await expect(themeItem(page).locator('.qd-menu__label')).toHaveText('Dark Mode');
    await expect(themeItem(page).locator('mat-icon')).toHaveAttribute('data-mat-icon-name', 'theme-dark-mode');
    await expect(page.locator('.qd-menu__value')).toHaveCount(0);

    await themeItem(page).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await open(page);
    await expect(themeItem(page).locator('.qd-menu__label')).toHaveText('Light Mode');
    await expect(themeItem(page).locator('mat-icon')).toHaveAttribute('data-mat-icon-name', 'theme-light-mode');

    await page.reload();
    await page.locator('.qd-menu__trigger').waitFor({ state: 'visible' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('stays in sync with the header toggle', async ({ page }) => {
    await page.locator('.theme-toggle-btn').first().click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await open(page);
    await expect(themeItem(page).locator('.qd-menu__label')).toHaveText('Light Mode');
  });

  test('keyboard: Enter opens the disclosure, Tab reaches the theme entry as the 8th stop, Enter switches the theme and focus returns to the menu button', async ({ page }) => {
    await page.locator('.qd-menu__trigger').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.qd-menu__trigger')).toHaveAttribute('aria-expanded', 'true');
    for (let i = 0; i < 8; i++) await page.keyboard.press('Tab');
    await expect(themeItem(page)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('.qd-menu__trigger')).toBeFocused();
  });

  test('Escape closes the disclosure and restores focus; no menu or menuitem roles exist (no "item X of 8")', async ({ page }) => {
    await open(page);
    await expect(page.locator('[role=menu], [role=menuitem]')).toHaveCount(0);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Escape');
    await expect(page.locator('.qd-menu__trigger')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.qd-menu__trigger')).toBeFocused();
  });
});
