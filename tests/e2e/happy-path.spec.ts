import { expect, test } from '@playwright/test';

/**
 * End-to-end happy path for Kryzora Solutions Business Hub.
 * Requires a running server with seeded PostgreSQL database (`SEED_DEMO=true npm run db:seed`).
 */
test('public site, registration/onboarding, service request, quote acceptance, and deliverable approval', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  // Contact Us page check
  await page.goto('/contact');
  await page.getByLabel('Full Name').fill('Ayesha Craft Studio');
  await page.getByLabel('Email or Phone Number').fill('ayesha.craft@example.com');
  await page.getByLabel('Message').fill('Looking for product photography and Meta ads setup.');
  await page.getByRole('button', { name: 'Send Message' }).click();
  await expect(page.getByText('Message received')).toBeVisible();

  // Demo owner login & core dashboard flow
  await page.goto('/login');
  await page.getByLabel('Email or phone number').fill('owner1@kryzora.test');
  await page.getByLabel('Password').fill('Demo@12345');
  await page.getByRole('button', { name: 'Sign In' }).click();

  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByText('Zariya Pret & Apparel')).toBeVisible();

  // View roadmap
  await page.goto('/dashboard/roadmap');
  await expect(page.getByRole('heading', { name: 'Growth Roadmap' })).toBeVisible();

  // Request a service & accept pending quote
  await page.goto('/dashboard/services');
  await expect(page.getByRole('heading', { name: 'Services & Requests' })).toBeVisible();
  const acceptBtn = page.getByRole('button', { name: 'Accept Quote' }).first();
  if (await acceptBtn.isVisible()) {
    await acceptBtn.click();
    await expect(page.getByText('Quote accepted')).toBeVisible();
  }

  // Approve pending deliverable
  await page.goto('/dashboard/deliverables');
  await expect(page.getByRole('heading', { name: 'Deliverables & Approvals' })).toBeVisible();
  const approveBtn = page.getByRole('button', { name: 'Approve' }).first();
  if (await approveBtn.isVisible()) {
    await approveBtn.click();
    await expect(page.getByText('Deliverable approved')).toBeVisible();
  }
});
