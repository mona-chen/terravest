import { test, expect } from '@playwright/test';

test('real database onboarding, investment request, and capital call', async ({ browser }) => {
  const investorEmail = `review-${Date.now()}@example.test`;
  const callTitle = `Review test call ${Date.now()}`;
  const password = 'ReviewPass123!';
  const investor = await browser.newContext();
  const admin = await browser.newContext();
  const paymentPublisher = await browser.newContext();
  const investorPage = await investor.newPage();
  const adminPage = await admin.newPage();
  const paymentPublisherPage = await paymentPublisher.newPage();
  const errors: string[] = [];
  investorPage.on('pageerror', error => errors.push(`investor: ${error.message}`));
  adminPage.on('pageerror', error => errors.push(`admin: ${error.message}`));

  await investorPage.goto('/portal/register');
  await investorPage.getByPlaceholder('John Doe').fill('Review Investor');
  await investorPage.getByPlaceholder('investor@terravest.cm').fill(investorEmail);
  await investorPage.locator('input[type="password"]').nth(0).fill(password);
  await investorPage.locator('input[type="password"]').nth(1).fill(password);
  await investorPage.getByRole('button', { name: 'Create Account' }).click();
  await expect(investorPage.getByRole('status')).toContainText('Registration received');

  await investorPage.goto('/portal/login');
  await investorPage.getByPlaceholder('you@example.com').fill(investorEmail);
  await investorPage.locator('input[type="password"]').fill(password);
  await investorPage.getByRole('button', { name: 'Sign in' }).click();
  await expect(investorPage.getByText(/pending|inactive|review/i).last()).toBeVisible();

  await adminPage.goto('/portal/login');
  await adminPage.getByPlaceholder('you@example.com').fill('admin@terravest.cm');
  await adminPage.locator('input[type="password"]').fill('admin123');
  await adminPage.getByRole('button', { name: 'Sign in' }).click();
  await expect(adminPage).toHaveURL(/\/portal\/admin\/dashboard/);
  await adminPage.goto('/portal/admin/payment-settings');
  const paymentInstructions = `Review-only payment settings ${Date.now()}: independently verify all transfer details before use.`;
  await adminPage.getByRole('textbox', { name: 'Official contact email' }).fill('payments@terravest.test');
  await adminPage.getByRole('combobox', { name: 'Admin authorized to confirm payments' }).selectOption({ label: 'System Administrator (admin@terravest.cm)' });
  await adminPage.getByRole('textbox', { name: 'Manual payment instructions' }).fill(paymentInstructions);
  await adminPage.getByRole('button', { name: 'Save draft' }).click();
  await expect(adminPage.getByRole('article').filter({ hasText: paymentInstructions })).toContainText('DRAFT');
  await paymentPublisherPage.goto('/portal/login');
  await paymentPublisherPage.getByPlaceholder('you@example.com').fill('approver@terravest.test');
  await paymentPublisherPage.locator('input[type="password"]').fill('SyntheticApproverPass123!');
  await paymentPublisherPage.getByRole('button', { name: 'Sign in' }).click();
  await expect(paymentPublisherPage).toHaveURL(/\/portal\/admin\/dashboard/);
  await paymentPublisherPage.goto('/portal/admin/payment-settings');
  await paymentPublisherPage.getByRole('article').filter({ hasText: paymentInstructions }).getByRole('button', { name: 'Verify and publish' }).click();
  await expect(paymentPublisherPage.getByRole('article').filter({ hasText: paymentInstructions })).toContainText('PUBLISHED');
  await adminPage.goto('/portal/admin/users');
  await adminPage.getByPlaceholder('Search users...').fill(investorEmail);
  await expect(adminPage.getByRole('row').filter({ hasText: investorEmail })).toContainText('PENDING');
  await adminPage.getByRole('row').filter({ hasText: investorEmail }).getByRole('button', { name: 'Review eligibility' }).click();
  const eligibilityDialog = adminPage.getByRole('dialog', { name: 'Review investor eligibility' });
  await eligibilityDialog.getByRole('textbox', { name: 'Internal case reference' }).fill(`CASE-${Date.now()}`);
  await eligibilityDialog.getByRole('checkbox').check();
  await eligibilityDialog.getByRole('button', { name: 'Approve and activate' }).click();
  await expect(adminPage.getByRole('row').filter({ hasText: investorEmail })).toContainText('ACTIVE');

  await investorPage.reload();
  await investorPage.getByPlaceholder('you@example.com').fill(investorEmail);
  await investorPage.locator('input[type="password"]').fill(password);
  await investorPage.getByRole('button', { name: 'Sign in' }).click();
  await expect(investorPage).toHaveURL(/\/portal\/dashboard/);
  await investorPage.goto('/portal/opportunities');
  await investorPage.getByRole('button', { name: 'Request review' }).first().click();
  await expect(investorPage.getByText(/Request review:/)).toBeVisible();
  await investorPage.getByRole('button', { name: /Submit request/i }).click();
  await expect(investorPage.getByText('Request received')).toBeVisible();
  await investorPage.getByRole('button', { name: 'Done' }).click();
  await investorPage.reload();
  await expect(investorPage.getByRole('region', { name: 'Your requests' })).toContainText('Awaiting team review');

  await adminPage.goto('/portal/admin/investment-requests');
  const requestRow = adminPage.getByRole('row').filter({ hasText: investorEmail });
  await expect(requestRow).toContainText('PENDING');
  await requestRow.getByRole('button', { name: 'Review' }).click();
  await adminPage.getByRole('dialog', { name: 'Review investment request' }).getByRole('button', { name: 'Mark contacted' }).click();
  await expect(requestRow).toContainText('CONTACTED');
  await requestRow.getByRole('button', { name: 'Review' }).click();
  await adminPage.getByRole('dialog', { name: 'Review investment request' }).getByRole('textbox').fill(`BANK-REVIEW-${Date.now()}`);
  await adminPage.getByRole('dialog', { name: 'Review investment request' }).getByRole('button', { name: 'Confirm cleared funds' }).click();
  await expect(requestRow).toContainText('FUNDED');
  await investorPage.reload();
  await expect(investorPage.getByRole('region', { name: 'Your requests' })).toContainText('Funds verified; allocation pending');

  await adminPage.goto('/portal/admin/capital-calls');
  await adminPage.getByRole('combobox', { name: 'Investor' }).selectOption({ label: `Review Investor (${investorEmail})` });
  await adminPage.getByPlaceholder('Call title').fill(callTitle);
  await adminPage.getByPlaceholder('Amount (USD)').fill('250');
  await adminPage.getByLabel('Due date').fill('2026-12-15T12:00');
  await adminPage.getByRole('button', { name: 'Create call' }).click();
  const callRow = adminPage.getByRole('row').filter({ hasText: callTitle });
  await expect(callRow).toContainText('PENDING');
  await investorPage.goto('/portal/capital-calls');
  await expect(investorPage.getByText(callTitle)).toBeVisible();
  await adminPage.reload();
  await adminPage.getByRole('row').filter({ hasText: callTitle }).getByRole('button', { name: 'Confirm payment' }).click();
  await adminPage.getByRole('dialog', { name: 'Confirm capital call payment' }).getByRole('textbox', { name: 'Payment reference' }).fill(`CALL-REVIEW-${Date.now()}`);
  await adminPage.getByRole('dialog', { name: 'Confirm capital call payment' }).getByRole('button', { name: 'Confirm' }).click();
  await expect(adminPage.getByRole('row').filter({ hasText: callTitle })).toContainText('PAID');
  await investorPage.reload();
  await expect(investorPage.getByText(callTitle)).toBeVisible();
  await expect(investorPage.getByText('paid', { exact: true }).first()).toBeVisible();
  expect(errors).toEqual([]);

  await investor.close();
  await admin.close();
  await paymentPublisher.close();
});

test('payment instructions require a second admin before investors can see them', async ({ browser }) => {
  const adminAuthor = await browser.newContext();
  const adminApprover = await browser.newContext();
  const investor = await browser.newContext();
  const authorPage = await adminAuthor.newPage();
  const approverPage = await adminApprover.newPage();
  const investorPage = await investor.newPage();
  const instructions = `Review transfer process ${Date.now()}: confirm the account details through the verified contact before sending funds.`;

  async function signIn(page: typeof authorPage, email: string, password: string) {
    await page.goto('/portal/login');
    await page.getByPlaceholder('you@example.com').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/portal\/(admin\/)?dashboard/);
  }

  await signIn(authorPage, 'admin@terravest.cm', 'admin123');
  await authorPage.goto('/portal/admin/payment-settings');
  await authorPage.getByRole('textbox', { name: 'Official contact email' }).fill('payments@terravest.test');
  await authorPage.getByRole('textbox', { name: 'Official contact phone' }).fill('+237 000 000 000');
  await authorPage.getByRole('combobox', { name: 'Admin authorized to confirm payments' }).selectOption({ label: 'System Administrator (admin@terravest.cm)' });
  await authorPage.getByRole('textbox', { name: 'Manual payment instructions' }).fill(instructions);
  await authorPage.getByRole('button', { name: 'Save draft' }).click();
  const draft = authorPage.getByRole('article').filter({ hasText: instructions });
  await expect(draft).toContainText('DRAFT');
  await expect(draft.getByRole('button', { name: 'Verify and publish' })).toBeDisabled();

  await signIn(investorPage, 'investor@terravest.cm', 'password123');
  const before = await investorPage.evaluate(async () => {
    const token = localStorage.getItem('terravest_access_token');
    const response = await fetch('/api/portal/payment-configuration', { headers: { Authorization: `Bearer ${token}` } });
    return (await response.json()).data?.instructions || '';
  });
  expect(before).not.toBe(instructions);

  await signIn(approverPage, 'approver@terravest.test', 'SyntheticApproverPass123!');
  await approverPage.goto('/portal/admin/payment-settings');
  const approverDraft = approverPage.getByRole('article').filter({ hasText: instructions });
  await approverDraft.getByRole('button', { name: 'Verify and publish' }).click();
  await expect(approverDraft).toContainText('PUBLISHED');
  const after = await investorPage.evaluate(async () => {
    const token = localStorage.getItem('terravest_access_token');
    const response = await fetch('/api/portal/payment-configuration', { headers: { Authorization: `Bearer ${token}` } });
    return (await response.json()).data?.instructions || '';
  });
  expect(after).toBe(instructions);

  await adminAuthor.close(); await adminApprover.close(); await investor.close();
});
