import {
	CARD_FONT,
	fillText,
	hexToRgb,
	SCALE,
	tableMeasure,
	WIDTH,
	withAlpha,
	wrapMessages,
	type Measure
} from '../canvas.ts';
import { SeededRandom } from '#lib/seeded-random.ts';
import type { Driver, Message } from '#lib/types.ts';

export const BACKGROUND = '#101828';

const PAD = 12;
const HEADER = 168;
const LINE = 28.8;
// Spacing of the audio wave's rows, which also sizes its dots.
const DOT = WIDTH / 9 / 6;
// Columns of dots per wave column. They sit closer than the rows, so the big bottom dots overlap.
const DOTS = 8;
const DOT_COLUMN = WIDTH / 9 / DOTS;
const MESSAGE_FONT = `400 24px ${CARD_FONT}`;

export const FONTS = [
	MESSAGE_FONT,
	`400 14px ${CARD_FONT}`,
	`700 36px ${CARD_FONT}`,
	`900 36px ${CARD_FONT}`,
	'700 72px "KH Interference F1"'
];

export const FONT_FILES = [
	'/fonts/formula1/Formula1-Regular.woff2',
	'/fonts/formula1/Formula1-Bold.woff2',
	'/fonts/formula1/Formula1-Black.woff2',
	'/fonts/kh-interference-f1/KHInterferenceF1-Bold.woff2'
];

function layout(messages: Message[], measure: Measure) {
	const { laid, lineCount } = wrapMessages(messages, WIDTH - PAD * 2, measure);
	const gaps = Math.max(0, laid.length - 1) * 16;
	// Header, messages with 24px above and below, then the 20px footer line and 8px under it.
	return { laid, height: HEADER + 24 + lineCount * LINE + gaps + 24 + 28 };
}

export function radioBoxHeight(messages: Message[]): number {
	return layout(messages, tableMeasure).height;
}

// color-mix(in oklab, color, white), half and half.
function lighten(hex: string): string {
	const linear = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
	const [r, g, b] = hexToRgb(hex).map(linear);
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	// White is L = 1, a = b = 0.
	const L = (0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s + 1) / 2;
	const A = (1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s) / 2;
	const B = (0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s) / 2;
	const l2 = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
	const m2 = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
	const s2 = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
	const rgb = [
		4.0767416621 * l2 - 3.3077115913 * m2 + 0.2309699292 * s2,
		-1.2684380046 * l2 + 2.6097574011 * m2 - 0.3413193965 * s2,
		-0.0041960863 * l2 - 0.7034186147 * m2 + 1.707614701 * s2
	].map((c) => {
		c = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
		return Math.round(Math.max(0, Math.min(1, c)) * 255);
	});
	return `rgb(${rgb.join(' ')})`;
}

// Dot sizes for each of the nine wave columns, largest first, seeded so a driver's wave never changes.
function wave(driver: Driver): { top: number[]; bottom: number[] }[] {
	const random = new SeededRandom(
		`${driver.team.name}-${driver.number}-${driver.name.first}-${driver.name.last}`
	);
	const sine = [0, 0.383, 0.707, 0.924, 1, 0.924, 0.707, 0.383, 0];
	const dots = (rows: number) => {
		const sizes: number[] = [];
		for (let row = 0; row <= rows; ++row) {
			// A gentle curve, so short columns fade over all their rows instead of the last one.
			sizes.push(0.95 - 0.65 * (row / rows) ** 1.5);
		}
		return sizes;
	};
	return sine.map((v) => {
		const noise = (random.next() - 0.5) * 12;
		const height = Math.max(0, Math.min(48, (v + 1) * 24 + noise));
		const rows = Math.round(height / DOT);
		return { top: dots(rows), bottom: dots(rows / 2) };
	});
}

export function drawRadioBox(
	canvas: HTMLCanvasElement,
	driver: Driver,
	messages: Message[],
	logo: HTMLImageElement | undefined
): void {
	const ctx = canvas.getContext('2d');
	if (ctx == null) {
		return;
	}
	const { color } = driver.team;

	ctx.font = MESSAGE_FONT;
	const { laid, height } = layout(messages, (text) => ctx.measureText(text).width);
	canvas.width = WIDTH * SCALE;
	canvas.height = Math.ceil(height) * SCALE;
	ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
	ctx.fillStyle = BACKGROUND;
	ctx.fillRect(0, 0, WIDTH, canvas.height);

	// Nine columns of dots, rising from the header's bottom edge with a faint reflection under it.
	const column = WIDTH / 9;
	for (const [direction, alpha] of [
		[-1, 0.8],
		[1, 0.2]
	]) {
		ctx.beginPath();
		for (const [i, { top, bottom }] of wave(driver).entries()) {
			const sizes = direction < 0 ? top : bottom;
			for (let dot = 0; dot < DOTS; dot++) {
				const x = i * column + DOT_COLUMN / 2 + dot * DOT_COLUMN;
				for (const [row, size] of sizes.entries()) {
					const y = HEADER + direction * (DOT / 2 + row * DOT);
					ctx.moveTo(x + (DOT / 2) * size, y);
					ctx.arc(x, y, (DOT / 2) * size, 0, Math.PI * 2);
				}
			}
		}
		ctx.fillStyle = withAlpha(color, alpha);
		ctx.fill();
	}

	const { name } = driver;
	ctx.font = `700 36px ${CARD_FONT}`;
	ctx.fillStyle = color;
	fillText(
		ctx,
		(name.display === 'first' ? name.first : name.last).toUpperCase(),
		WIDTH - PAD,
		30,
		'right'
	);
	ctx.font = `900 36px ${CARD_FONT}`;
	ctx.fillStyle = '#fff';
	fillText(ctx, 'RADIO', WIDTH - PAD, 66, 'right');

	// The number keeps its ligatures, with a gradient towards the top left.
	ctx.font = '700 72px "KH Interference F1"';
	const number = String(driver.number);
	const metrics = ctx.measureText(number);
	const gradient = ctx.createLinearGradient(PAD + metrics.width, HEADER - PAD, PAD, 84);
	gradient.addColorStop(0, lighten(color));
	gradient.addColorStop(0.6, color);
	ctx.fillStyle = gradient;
	const ascent = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent;
	const descent = metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent;
	ctx.fillText(number, PAD, 120 + (ascent - descent) / 2);

	if (logo != null && logo.naturalWidth > 0) {
		const k = Math.min(64 / logo.naturalWidth, 64 / logo.naturalHeight);
		const w = logo.naturalWidth * k;
		const h = logo.naturalHeight * k;
		ctx.drawImage(logo, WIDTH - PAD - w, 120 - h / 2, w, h);
	}

	ctx.font = MESSAGE_FONT;
	let y = HEADER + 24;
	for (const message of laid) {
		const team = message.type === 'team';
		ctx.fillStyle = team ? '#fff' : color;
		for (const line of message.lines) {
			fillText(ctx, line, team ? PAD : WIDTH - PAD, y + LINE / 2, team ? 'left' : 'right');
			y += LINE;
		}
		y += 16;
	}

	ctx.font = `400 14px ${CARD_FONT}`;
	ctx.fillStyle = '#fff';
	fillText(ctx, '@F1RadioMeme', WIDTH / 2, Math.ceil(height) - 18, 'center');
}
