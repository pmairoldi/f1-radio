import { expect, test } from '@playwright/test';

test('downloads the image when the clipboard API is unavailable', async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'clipboard', {
			value: undefined
		});
		Object.defineProperty(window, 'ClipboardItem', {
			value: undefined
		});
	});

	await page.route('**/relay-ujOT/**', (route) => route.fulfill({ status: 204, body: '' }));
	await page.goto('/?d=lando_norris&m=driver%3ATest');
	// A click before hydration does nothing. SvelteKit adds this element once the page has mounted.
	await page.locator('#svelte-announcer').waitFor({ state: 'attached' });

	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Copy' }).click();

	expect((await download).suggestedFilename()).toBe('f1-radio-meme.png');
});

test('downloads the image when the clipboard write is denied', async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'clipboard', {
			value: {
				write: () => Promise.reject(new DOMException('Write permission denied.', 'NotAllowedError'))
			}
		});
	});

	await page.route('**/relay-ujOT/**', (route) => route.fulfill({ status: 204, body: '' }));
	await page.goto('/?d=lando_norris&m=driver%3ATest');
	// A click before hydration does nothing. SvelteKit adds this element once the page has mounted.
	await page.locator('#svelte-announcer').waitFor({ state: 'attached' });

	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Copy' }).click();

	expect((await download).suggestedFilename()).toBe('f1-radio-meme.png');
});

test('copies when Safari takes away clipboard permission after mousedown', async ({
	page,
	browserName
}) => {
	test.skip(browserName !== 'webkit', 'Only Safari does this');

	await page.addInitScript(() => {
		let allowed = false;
		window.addEventListener('mousedown', () => (allowed = true), true);
		window.addEventListener('mouseup', () => (allowed = false), true);

		const results: string[] = [];
		Object.assign(window, { results });
		Object.defineProperty(window, 'ClipboardItem', {
			value: class {
				constructor(readonly items: Record<string, Promise<Blob>>) {}
			}
		});
		Object.defineProperty(navigator, 'clipboard', {
			value: {
				write: async ([item]: [{ items: Record<string, Promise<Blob>> }]) => {
					if (!allowed) {
						throw new DOMException('Write permission denied.', 'NotAllowedError');
					}
					try {
						results.push((await item.items['image/png']).type);
					} catch (error) {
						results.push('cancelled');
						throw error;
					}
				}
			}
		});
	});

	await page.route('**/relay-ujOT/**', (route) => route.fulfill({ status: 204, body: '' }));
	await page.goto('/?d=lando_norris&m=driver%3ATest');
	// A click before hydration does nothing. SvelteKit adds this element once the page has mounted.
	await page.locator('#svelte-announcer').waitFor({ state: 'attached' });

	const copy = page.getByRole('button', { name: 'Copy' });
	const results = () => page.evaluate(() => (window as unknown as { results: string[] }).results);

	await copy.hover();
	await page.mouse.down();
	await page.mouse.move(0, 0);
	await page.mouse.up();
	await expect.poll(results).toEqual(['cancelled']);

	await copy.click();
	await expect.poll(results).toEqual(['cancelled', 'image/png']);
});
