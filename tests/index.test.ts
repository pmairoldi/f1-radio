import { expect, test } from '@playwright/test';

test('can create a radio message', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1, name: 'F1 Radio Meme' })).toBeVisible();
});

test('ignores unknown drivers, including names of built-in object properties', async ({ page }) => {
	for (const driver of ['nobody', 'toString']) {
		const response = await page.goto(`/?d=${driver}`);
		expect(response?.status()).toBe(200);
		await expect(page.getByLabel('Pick a driver:')).toHaveValue('');
	}
});

test('keeps colons in messages and ignores unknown message types', async ({ page }) => {
	await page.goto('/?d=lando_norris&m=hello&m=foo%3Abar&m=team%3ALap%2012%3A34%3A56');

	const input = page.getByRole('textbox', { name: 'Enter a message' });
	await expect(input).toHaveCount(1);
	await expect(input).toHaveValue('Lap 12:34:56');
	await expect(page.getByText('"Lap 12:34:56"')).toBeVisible();

	// An edit made before hydration is lost, so retry until the card shows it.
	await expect(async () => {
		await input.fill('driver: Box: now');
		await expect(page.getByText('"driver: Box: now"')).toBeVisible({ timeout: 500 });
	}).toPass();

	await page.reload();
	await expect(input).toHaveValue('driver: Box: now');
});
