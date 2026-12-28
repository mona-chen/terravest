import { test, expect } from '@playwright/test';

test.describe('Landing Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('states what the company is and offers a route to each audience', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1, name: 'Capital that holds its ground.' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Apply as an investor' }).first()).toHaveAttribute('href', '/portal/register');
    await expect(page.getByRole('link', { name: 'See what we back' })).toHaveAttribute('href', '/investment-criteria');
  });

  for (const [id, heading] of [
    ['approach', 'How we invest, one stage at a time'],
    ['sectors', 'Nine sectors, layer by layer'],
    ['governance', 'Trust is built in the structure'],
    ['portal', 'You can see every step of your investment'],
    ['presence', 'Rooted in Cameroon, working across the continent'],
    ['team', 'The people you will deal with'],
    ['faq', 'Before you get in touch'],
    ['contact', 'Start the climb'],
  ]) {
    test(`has the ${id} section`, async ({ page }) => {
      await expect(page.locator(`#${id}`).getByRole('heading', { level: 2, name: heading })).toBeVisible();
    });
  }

  test('opens one sector at a time', async ({ page }) => {
    const first = page.getByRole('button', { name: 'Agriculture & agri-processing' });
    const last = page.getByRole('button', { name: 'Energy & utilities' });
    await expect(first).toHaveAttribute('aria-expanded', 'true');
    await last.click();
    await expect(last).toHaveAttribute('aria-expanded', 'true');
    await expect(first).toHaveAttribute('aria-expanded', 'false');
  });

  test('shows the portal panel for the chosen step', async ({ page }) => {
    await page.locator('#portal').getByRole('button', { name: /^Commit/ }).click();
    await expect(page.locator('#portal').getByText('Investment request', { exact: true })).toBeVisible();
  });

  test('opens and closes the menu on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Menu' }).click();
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeHidden();
  });

  for (const [name, path] of [
    ['Investment criteria', '/investment-criteria'],
    ['Leadership', '/leadership'],
    ['Case studies', '/case-studies'],
    ['News', '/news'],
    ['Careers', '/careers'],
    ['Investor portal', '/portal/login'],
  ]) {
    test(`footer links to ${name}`, async ({ page }) => {
      await page.locator('footer').getByRole('link', { name }).click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.locator('h1, h2').first()).toBeVisible();
    });
  }
});
