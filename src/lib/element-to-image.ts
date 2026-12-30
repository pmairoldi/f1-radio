import { snapdom } from '@zumer/snapdom';

export async function getImage(output: HTMLElement): Promise<Blob> {
	// SnapDOM leaves out images that have not loaded yet.
	await Promise.all([
		document.fonts.ready,
		...Array.from(output.querySelectorAll('img'), (img) => img.decode().catch(() => {}))
	]);

	const options = { type: 'png', scale: 3, dpr: 1, embedFonts: true } as const;
	const capture = await snapdom(output, options);

	if (navigator.vendor.startsWith('Apple')) {
		// Safari can leave text and images out of the first draw, so throw that one away.
		await capture.toCanvas(options);
	}

	return capture.toBlob(options);
}
