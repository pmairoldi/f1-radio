import { snapdom, type SnapdomOptions } from '@zumer/snapdom';

// The faces RadioBox draws with. Keep in sync with static/fonts.css.
const fontFaces = [
	{ family: 'Formula1', weight: 400, url: '/fonts/formula1/Formula1-Regular.woff2' },
	{ family: 'Formula1', weight: 700, url: '/fonts/formula1/Formula1-Bold.woff2' },
	{ family: 'Formula1', weight: 900, url: '/fonts/formula1/Formula1-Black.woff2' },
	{
		family: 'KH Interference F1',
		weight: 700,
		url: '/fonts/kh-interference-f1/KHInterferenceF1-Bold.woff2'
	}
];

type LocalFont = { family: string; weight: number; src: string };

let loadedFonts: Promise<LocalFont[]> | undefined;

function loadFonts(): Promise<LocalFont[]> {
	loadedFonts ??= Promise.all(
		fontFaces.map(async ({ family, weight, url }) => ({
			family,
			weight,
			src: await fetchDataUrl(url)
		}))
	).catch((error) => {
		loadedFonts = undefined; // Let the next export try again.
		throw error;
	});
	return loadedFonts;
}

async function fetchDataUrl(url: string): Promise<string> {
	// The page has usually loaded the font already, so use that copy without asking the server.
	const response = await fetch(url, { cache: 'force-cache' });
	if (!response.ok) {
		throw new Error(`Couldn't load font ${url} (HTTP ${response.status})`);
	}
	const blob = await response.blob();
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(reader.result as string);
		reader.onerror = () => reject(reader.error);
		reader.readAsDataURL(blob);
	});
}

export async function getImage(output: HTMLElement): Promise<Blob> {
	const [localFonts] = await Promise.all([
		loadFonts(),
		document.fonts.ready,
		// SnapDOM leaves out images that have not loaded yet.
		...Array.from(output.querySelectorAll('img'), (img) => img.decode().catch(() => {}))
	]);

	const options: SnapdomOptions = {
		type: 'png',
		scale: 3,
		dpr: 1,
		embedFonts: true,
		// SnapDOM drops a font without an error when it takes over 3 seconds to load, so load
		// the fonts here and keep SnapDOM from requesting them itself.
		localFonts,
		excludeFonts: { domains: [location.host] }
	};
	const capture = await snapdom(output, options);

	if (navigator.vendor.startsWith('Apple')) {
		// Safari can leave text and images out of the first draw, so throw that one away.
		await capture.toCanvas(options);
	}

	return capture.toBlob(options);
}
