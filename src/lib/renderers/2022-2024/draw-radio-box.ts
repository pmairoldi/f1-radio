import {
	CARD_FONT,
	fillText,
	SCALE,
	tableMeasure,
	WIDTH,
	withAlpha,
	wrapMessages,
	type Measure
} from '../canvas.ts';
import { SeededRandom } from '#lib/seeded-random.ts';
import type { Driver, Message } from '#lib/types.ts';

export const BACKGROUND = '#16181c';

const PAD = 20;
const HEADER = 144;
const MESSAGE_PAD = 24;
const LINE = 28.8;
const GAP = 32;
const MESSAGE_FONT = `italic 400 24px ${CARD_FONT}`;
// The name and "Radio" lean like `transform: skewX(-10deg)`.
const SKEW = Math.tan((10 * Math.PI) / 180);
const HIGHLIGHT = 'rgb(255 255 255 / 0.1)';

export const FONTS = [
	MESSAGE_FONT,
	`400 14px ${CARD_FONT}`,
	`700 34px ${CARD_FONT}`,
	`700 36px ${CARD_FONT}`
];

export const FONT_FILES = [
	'/fonts/formula1/Formula1-Regular.woff2',
	'/fonts/formula1/Formula1-Bold.woff2'
];

function layout(messages: Message[], measure: Measure) {
	const { laid, lineCount } = wrapMessages(messages, WIDTH - MESSAGE_PAD * 2, measure);
	const gaps = Math.max(0, laid.length - 1) * GAP;
	// Header, a 2px border, messages with 24px above and below, then the 20px footer line and 8px
	// under it.
	const height = HEADER + 2 + MESSAGE_PAD + lineCount * LINE + gaps + MESSAGE_PAD + 28;
	return { laid, height };
}

export function radioBoxHeight(messages: Message[]): number {
	return layout(messages, tableMeasure).height;
}

// Bar heights as percentages, a sine with noise seeded so a driver's wave never changes.
function wave(driver: Driver): number[] {
	const random = new SeededRandom(
		`${driver.team.name}-${driver.number}-${driver.name.first}-${driver.name.last}`
	);
	const sine = [
		0, 1, 2, 5, 8, 11, 16, 21, 26, 32, 38, 44, 50, 56, 62, 68, 74, 79, 84, 89, 92, 95, 98, 99, 100,
		100, 99, 98, 95, 92, 89, 84, 79, 74, 68, 62, 56, 50, 44, 38, 32, 26, 21, 16, 11, 8, 5, 2, 1, 0
	];
	return sine.map((v) => v + (random.next() - 0.5) * 40);
}

// A gradient from 10% white to nothing over 80px, the light at the top of each section.
function highlight(ctx: CanvasRenderingContext2D, top: number, bottom: number) {
	const gradient = ctx.createLinearGradient(0, top, 0, top + 80);
	gradient.addColorStop(0, HIGHLIGHT);
	gradient.addColorStop(1, 'transparent');
	ctx.fillStyle = gradient;
	ctx.fillRect(0, top, WIDTH, bottom - top);
}

// Right-aligned bold text in a line box of its font size, leaning about its middle.
function skewedText(ctx: CanvasRenderingContext2D, text: string, middle: number) {
	ctx.setTransform(SCALE, 0, -SCALE * SKEW, SCALE, SCALE * SKEW * middle, 0);
	fillText(ctx, text, WIDTH - PAD, middle, 'right');
	ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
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
	highlight(ctx, 0, HEADER);

	const { name } = driver;
	ctx.font = `700 34px ${CARD_FONT}`;
	ctx.fillStyle = color;
	skewedText(ctx, (name.display === 'first' ? name.first : name.last).toUpperCase(), 41);

	// The logo fits in 64×36 and sits 12px left of "Radio", centred on it.
	ctx.font = `700 36px ${CARD_FONT}`;
	if (logo != null && logo.naturalWidth > 0) {
		const k = Math.min(1, 64 / logo.naturalWidth, 36 / logo.naturalHeight);
		const w = logo.naturalWidth * k;
		const h = logo.naturalHeight * k;
		const right = WIDTH - PAD - ctx.measureText('RADIO').width - 12;
		ctx.drawImage(logo, right - w, 76 - h / 2, w, h);
	}
	ctx.fillStyle = '#fff';
	skewedText(ctx, 'RADIO', 76);

	// 50 bars 4px apart, centred, each glowing like `filter: drop-shadow(0 -2px 8px) blur(1px)`.
	// The bars are one colour, so the blurred bars and their glow are both shadows of them, cast
	// from off the canvas, which Safari draws where it does not support `ctx.filter`. Blurring is
	// slow, so the bars are drawn sharp on a layer of their own and the layer is blurred, twice
	// rather than twice per bar.
	const bottom = 126;
	const radius = Math.hypot(2, 28);
	const bars = document.createElement('canvas');
	bars.width = WIDTH * SCALE;
	bars.height = 28 * SCALE;
	const layer = bars.getContext('2d') as CanvasRenderingContext2D;
	layer.setTransform(SCALE, 0, 0, SCALE, 0, -(bottom - 28) * SCALE);
	for (const [i, value] of wave(driver).entries()) {
		if (value <= 0) {
			continue;
		}
		// Solid up to a quarter of the bar's height, then fading out at its height.
		const solid = value / 400;
		const end = value / 100;
		const x = (WIDTH - 50 * 8 + 4) / 2 + i * 8;
		const gradient = layer.createRadialGradient(x + 2, bottom, 0, x + 2, bottom, radius);
		gradient.addColorStop(0, color);
		gradient.addColorStop(Math.min(1, solid), color);
		gradient.addColorStop(
			Math.min(1, end),
			withAlpha(color, end > 1 ? (end - 1) / (end - solid) : 0)
		);
		layer.fillStyle = gradient;
		layer.fillRect(x, bottom - 28, 4, 28);
	}
	// The glow, 4px of blur on top of the bars' 1px, then the bars. Shadows are in device pixels,
	// and a shadow's blur is twice its standard deviation.
	const away = WIDTH * 2;
	ctx.save();
	ctx.translate(-away, 0);
	ctx.shadowColor = color;
	ctx.shadowOffsetX = away * SCALE;
	for (const [offsetY, sigma] of [
		[-2, Math.hypot(4, 1)],
		[0, 1]
	]) {
		ctx.shadowOffsetY = offsetY * SCALE;
		ctx.shadowBlur = 2 * sigma * SCALE;
		ctx.drawImage(bars, 0, bottom - 28, WIDTH, 28);
	}
	ctx.restore();

	// The separator: 4px of background, then 2px of team colour.
	ctx.fillStyle = BACKGROUND;
	ctx.fillRect(0, bottom, WIDTH, 4);
	ctx.fillStyle = color;
	ctx.fillRect(0, bottom + 4, WIDTH, 2);

	ctx.fillStyle = 'rgb(255 255 255 / 0.15)';
	ctx.fillRect(0, HEADER, WIDTH, 2);
	highlight(ctx, HEADER + 2, height);

	ctx.font = MESSAGE_FONT;
	let y = HEADER + 2 + MESSAGE_PAD;
	for (const message of laid) {
		const team = message.type === 'team';
		ctx.fillStyle = team ? '#fff' : color;
		for (const line of message.lines) {
			fillText(
				ctx,
				line,
				team ? MESSAGE_PAD : WIDTH - MESSAGE_PAD,
				y + LINE / 2,
				team ? 'left' : 'right'
			);
			y += LINE;
		}
		y += GAP;
	}

	ctx.font = `400 14px ${CARD_FONT}`;
	ctx.fillStyle = '#fff';
	fillText(ctx, '@F1RadioMeme', WIDTH / 2, height - 18, 'center');
}
