import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

test('exported image is stable for a driver and team conversation', async ({ page }) => {
	const image = await exportImage(
		page,
		'/?d=lando_norris&m=driver%3ABox%20box%20box&m=team%3ACopy%20that'
	);

	expect(image).toMatchSnapshot('mclaren-driver-team.png', { maxDiffPixels: 25 });
});

test('exported image is stable for a driver message', async ({ page }) => {
	const image = await exportImage(page, '/?d=charles_leclerc&m=driver%3AWe%20are%20checking');

	expect(image).toMatchSnapshot('ferrari-driver.png', { maxDiffPixels: 25 });
});

test('exported image includes a logo that loads slowly', async ({ page }) => {
	await page.route('**/mclaren-logo*', async (route) => {
		await new Promise((resolve) => setTimeout(resolve, 1000));
		await route.continue();
	});
	const image = await exportImage(
		page,
		'/?d=lando_norris&m=driver%3ABox%20box%20box&m=team%3ACopy%20that'
	);

	expect(image).toMatchSnapshot('mclaren-driver-team.png', { maxDiffPixels: 25 });
});

test('exported image keeps its fonts when one loads slowly', async ({ page }) => {
	await page.route('**/Formula1-Bold.woff2', async (route) => {
		await new Promise((resolve) => setTimeout(resolve, 2000));
		await route.continue();
	});

	const image = await exportImage(
		page,
		'/?d=lando_norris&m=driver%3ABox%20box%20box&m=team%3ACopy%20that'
	);

	expect(image).toMatchSnapshot('mclaren-driver-team.png', { maxDiffPixels: 25 });
});

test('exported image matches the driver selected after an earlier export', async ({ page }) => {
	await exportImage(page, '/?d=charles_leclerc&m=driver%3ABox%20box%20box&m=team%3ACopy%20that');
	await page.locator('select[name=driver]').selectOption('lando_norris');
	await expect(page.locator('figcaption')).toContainText('Norris Radio, 1, McLaren');

	expect(await downloadImage(page)).toMatchSnapshot('mclaren-driver-team.png', {
		maxDiffPixels: 25
	});
});

async function exportImage(page: Page, url: string): Promise<Buffer> {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'clipboard', {
			value: undefined
		});
		Object.defineProperty(window, 'ClipboardItem', {
			value: undefined
		});
	});

	await page.route('**/relay-ujOT/**', (route) => route.fulfill({ status: 204, body: '' }));
	await page.goto(url);
	// A click before hydration does nothing. SvelteKit adds this element once the page has mounted.
	await page.locator('#svelte-announcer').waitFor({ state: 'attached' });
	// Click without waiting for fonts or the logo: the export waits for them itself.

	return downloadImage(page);
}

async function downloadImage(page: Page): Promise<Buffer> {
	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Copy' }).click();
	const path = await (await download).path();

	return readFile(path);
}
