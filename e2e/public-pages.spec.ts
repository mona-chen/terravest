import { test, expect } from '@playwright/test';

const pages = [
  ['/investment-criteria', 'What we look for in a company', 'Investment criteria'],
  ['/leadership', 'Who runs TerraVest', 'Leadership'],
  ['/case-studies', 'How the work gets done', 'Case studies'],
  ['/news', 'News from TerraVest', 'News'],
  ['/careers', 'Build companies with us', 'Careers'],
];

test.describe('Public pages', () => {
  for (const [path, heading, title] of pages) {
    test(`${path} has its heading, title, navigation and footer`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      await expect(page).toHaveTitle(`${title} | TerraVest Holdings`);
      await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
      await expect(page.locator('footer')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    });
  }

  test('header links lead back to a landing page section', async ({ page }) => {
    await page.goto('/leadership');
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Governance' }).click();
    await expect(page).toHaveURL(/\/#governance$/);
    await expect(page.locator('#governance')).toBeInViewport();
  });

  test('a page opened from a footer link starts at the top', async ({ page }) => {
    await page.goto('/news');
    await page.locator('footer').getByRole('link', { name: 'Careers' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Build companies with us' })).toBeInViewport();
  });

  test('news can be filtered, searched and cleared', async ({ page }) => {
    await page.goto('/news');
    await page.getByRole('button', { name: 'Portfolio' }).click();
    await expect(page.locator('main article')).toHaveCount(2);
    await page.getByLabel('Search news').fill('nothing matches this');
    await expect(page.getByText('No articles match.')).toBeVisible();
    await page.getByRole('button', { name: 'Clear search and filters' }).click();
    await expect(page.locator('main article')).toHaveCount(6);
  });

  test('a job shows its requirements and an application link', async ({ page }) => {
    await page.goto('/careers');
    await page.getByRole('button', { name: 'Operations' }).click();
    await expect(page.locator('details')).toHaveCount(1);
    await page.getByText('Portfolio Operations Manager').click();
    await expect(page.getByRole('link', { name: 'Apply by email' })).toHaveAttribute('href', /^mailto:.+Portfolio%20Operations%20Manager$/);
  });
});
