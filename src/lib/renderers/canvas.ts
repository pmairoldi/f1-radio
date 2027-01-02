import type { Driver, Message } from '#lib/types.ts';
import { getContext, setContext } from 'svelte';

/** What each renderer draws its card with. */
export interface RadioBoxDesign {
	/** The faces the card draws with, as declared in static/fonts.css. */
	FONTS: string[];
	/** The files of those faces, which the page preloads so drawing need not wait for them. */
	FONT_FILES: string[];
	/** The card's background, shown until the first drawing. */
	BACKGROUND: string;
	/** The card's height in CSS pixels, without a canvas. */
	radioBoxHeight(messages: Message[]): number;
	/** Draws the card for these messages, sizing the canvas to fit them. */
	drawRadioBox(
		canvas: HTMLCanvasElement,
		driver: Driver,
		messages: Message[],
		logo: HTMLImageElement | undefined
	): void;
}

const PRELOADS = Symbol('preloads');

/** Starts a page's list of preloaded files, so a page with many cards preloads each file once. */
export function trackPreloads(): void {
	setContext(PRELOADS, new Set<string>());
}

/** Whether this card should preload the file: true the first time a page asks for it. */
export function claimPreload(file: string): boolean {
	const preloads = getContext<Set<string> | undefined>(PRELOADS);
	if (preloads?.has(file)) {
		return false;
	}
	preloads?.add(file);
	return true;
}

export const WIDTH = 320;
export const SCALE = 3;

// Formula1 Regular advance widths at 24px, so the server lays out messages as the browser will.
const CHARS = ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`{|}~‘’“”…–—';
const ADVANCES = [
	6.24, 6.38, 10.8, 19.99, 17.33, 20.59, 20.59, 6.24, 8.81, 8.81, 12.55, 13.1, 6.62, 8.06, 6.36,
	7.92, 19.2, 15.05, 17.47, 17.02, 19.13, 17.14, 17.35, 16.61, 18.07, 17.35, 6.36, 6.79, 11.06,
	12.14, 11.06, 15.02, 21.43, 20.64, 18.72, 18.14, 19.56, 18.19, 17.71, 19.92, 21.24, 7.56, 15.12,
	18.84, 16.1, 27.38, 23.28, 20.88, 18.86, 20.4, 19.27, 17.33, 17.88, 21.12, 19.44, 29.57, 19.42,
	18.72, 16.92, 8.81, 7.92, 8.81, 16.97, 9.26, 16.97, 8.76, 7.44, 8.76, 20.64, 6.14, 6.14, 9.67,
	9.67, 15.96, 11.66, 16.46
];
const advances = new Map([...CHARS].map((ch, i) => [ch, ADVANCES[i]]));

// Formula1 Regular kerning between these characters, in thousandths of the font size: each entry
// is a pair of characters then the adjustment, read from the font's GPOS table.
const KERNING = [
	'"0-20 "4-70 "6-20 "A-80 "C-20 "G-20 "J-210 "M-30 "O-20 "Q-20 $/-30 &T-50 &V-60 &W-30',
	"&Y-80 '0-20 '4-70 '6-20 'A-80 'C-20 'G-20 'J-210 'M-30 'O-20 'Q-20 (4-30 (8-20",
	'*4-50 *A-100 *J-160 *M-30 +1-60 +2-20 +3-20 +7-120 +A-20 +J-70 +S-40 +T-110 +V-60 +W-30',
	'+X-20 +Y-80 +Z-20 ,0-30 ,4-60 ,5-20 ,6-30 ,7-80 ,8-30 ,9-20 ,C-30 ,G-30 ,O-30 ,Q-30',
	',T-90 ,V-160 ,W-130 ,Y-230 -1-60 -2-20 -3-20 -7-120 -A-20 -J-70 -S-40 -T-110 -V-60 -W-30',
	'-X-20 -Y-80 -Z-20 .0-30 .4-60 .5-20 .6-30 .7-80 .8-30 .9-20 .C-30 .G-30 .O-30 .Q-30',
	'.T-90 .V-160 .W-130 .Y-230 /&-50 /+-40 /--40 /0-20 /4-60 /6-20 /8-20 /=-40 /A-80 /C-20',
	'/G-20 /J-40 /M-30 /N-20 /O-20 /Q-20 /–-40 /—-40 0)-10 0,-30 0.-30 0/-40 02-40 03-10',
	'07-60 0A-20 0J-40 0T-20 0V-20 0W-20 0X-20 0Y-40 0Z-10 0]-10 0}-10 0…-30 1"-100 1\'-100',
	'1+-30 1--30 10-30 14-50 16-30 17-70 1=-30 1C-30 1G-30 1O-30 1Q-30 1T-90 1V-90 1W-70',
	'1Y-100 1\\-70 1‘-100 1’-100 1“-100 1”-100 1–-30 1—-30 2+-20 2,-10 2--20 2.-10 20-30',
	'24-50 26-30 27-20 2=-20 2C-30 2G-30 2O-30 2Q-30 2…-10 2–-20 2—-20 3)-20 3,-30 3.-30',
	'3/-20 37-40 3:-20 3;-20 3?-30 3A-10 3T-20 3V-40 3W-40 3X-20 3Y-40 3\\-10 3]-20 3}-20',
	'3…-30 4"-40 4\'-40 4,-20 4.-20 43-20 47-70 49-20 4:-20 4;-20 4J-20 4T-40 4V-40 4W-40',
	'4Y-40 4\\-40 4‘-40 4’-40 4“-40 4”-40 4…-20 5,-20 5.-20 5/-20 57-30 5:-20 5;-20 5J-20',
	'5…-20 6,-10 6.-10 6…-10 7+-60 7,-170 7--60 7.-170 7/-100 70-20 72-20 74-90 76-20 78-20',
	'7=-60 7A-120 7C-20 7G-20 7J-100 7M-50 7O-20 7Q-20 7…-170 7–-60 7—-60 8)-20 8,-30 8.-30',
	'8/-20 87-40 8:-20 8;-20 8?-30 8A-10 8T-20 8V-40 8W-40 8X-20 8Y-40 8\\-10 8]-20 8}-20',
	'8…-30 9)-10 9,-30 9.-30 9/-40 92-40 93-10 97-60 9A-20 9J-40 9T-20 9V-20 9W-20 9X-20',
	'9Y-40 9Z-10 9]-10 9}-10 9…-30 :4-20 :Y-20 ;4-20 ;Y-20 =1-60 =2-20 =3-20 =7-120 =A-20',
	'=J-70 =S-40 =T-110 =V-60 =W-30 =X-20 =Y-80 =Z-20 >A-20 >T-70 >W-50 @T-60 @V-50 @W-40',
	'@X-20 @Y-50 @\\-30 A"-80 A&-20 A\'-80 A*-100 A+-20 A--20 A0-20 A4-30 A6-20 A7-60 A8-10',
	'A<-20 A=-20 A?-70 A@-40 AC-20 AG-20 AO-20 AQ-20 AT-110 AU-30 AV-110 AW-100 AY-140 A\\-60',
	'A‘-80 A’-80 A“-80 A”-80 A–-20 A—-20 B)-20 B,-30 B.-30 B/-20 B7-40 B:-20 B;-20 B?-30',
	'BA-10 BT-20 BV-40 BW-40 BX-20 BY-40 B\\-10 B]-20 B}-20 B…-30 C&-30 C+-30 C--30 C0-30',
	'C4-50 C6-30 C=-30 CC-30 CG-30 CO-30 CQ-30 C–-30 C—-30 D)-10 D,-30 D.-30 D/-40 D2-40',
	'D3-10 D7-60 DA-20 DJ-40 DT-20 DV-20 DW-20 DX-20 DY-40 DZ-10 D]-10 D}-10 D…-30 E&-20',
	'F&-40 F,-120 F.-120 F/-30 F0-20 F4-20 F6-20 F7-40 FA-90 FC-20 FG-20 FJ-250 FN-40 FO-20',
	'FQ-20 F…-120 GA-10 GJ-10 GT-20 JA-30 JM-10 K"-20 K\'-20 K+-70 K--70 K0-40 K4-60 K6-40',
	'K=-70 KC-40 KG-40 KO-40 KQ-40 K‘-20 K’-20 K“-20 K”-20 K–-70 K—-70 L"-80 L\'-80 L*-150',
	'L+-70 L--70 L0-30 L4-40 L6-30 L7-100 L=-70 L?-50 LC-30 LG-30 LO-30 LQ-30 LT-160 LU-30',
	'LV-140 LW-120 LY-180 L\\-70 L‘-80 L’-80 L“-80 L”-80 L–-70 L—-70 M"-30 M\'-30 M*-30 M0-10',
	'M6-10 M?-20 M@-20 MC-10 MG-10 MO-10 MQ-10 MT-60 MV-60 MW-60 MY-80 M\\-50 M‘-30 M’-30',
	'M“-30 M”-30 N/-20 NA-10 NJ-20 NT-20 NV-30 NW-20 NY-30 O)-10 O,-30 O.-30 O/-40 O2-40',
	'O3-10 O7-60 OA-20 OJ-40 OT-20 OV-20 OW-20 OX-20 OY-40 OZ-10 O]-10 O}-10 O…-30 P&-50',
	'P+-40 P,-120 P--40 P.-120 P/-70 P4-40 P8-20 P=-40 PA-100 PJ-250 PM-50 PS-10 PV-20 PW-20',
	'PX-40 PY-30 PZ-40 P…-120 P–-40 P—-40 Q)-10 Q,-30 Q.-30 Q/-40 Q2-40 Q3-10 Q7-60 QA-20',
	'QJ-40 QT-20 QV-20 QW-20 QX-20 QY-40 QZ-10 Q]-10 Q}-10 Q…-30 R+-20 R--20 R0-10 R4-30',
	'R6-10 R=-20 RC-10 RG-10 RJ-40 RO-10 RQ-10 RV-20 RW-30 RY-30 R–-20 R—-20 S/-30 S0-10',
	'S6-10 SA-10 SC-10 SG-10 SJ-10 SO-10 SQ-10 ST-40 SZ-10 T&-140 T+-110 T,-90 T--110 T.-90',
	'T/-120 T0-20 T4-120 T6-20 T8-20 T<-70 T=-110 TA-110 TC-20 TG-20 TJ-180 TM-60 TN-20 TO-20',
	'TQ-20 TS-10 T_-60 T…-90 T–-110 T—-110 U/-50 UA-30 UJ-30 V&-100 V+-60 V,-130 V--60 V.-130',
	'V/-100 V0-20 V4-50 V6-20 V8-30 V=-60 VA-110 VC-20 VG-20 VJ-160 VM-60 VN-30 VO-20 VQ-20',
	'VS-10 VZ-20 V_-50 V…-130 V–-60 V—-60 W&-50 W+-30 W,-90 W--30 W.-90 W/-100 W0-20 W3-20',
	'W4-70 W6-20 W8-20 W<-50 W=-30 WA-100 WC-20 WG-20 WJ-130 WM-60 WN-20 WO-20 WQ-20 WS-20',
	'WZ-10 W_-50 W…-90 W–-30 W—-30 X&-20 X+-20 X--20 X0-20 X4-20 X6-20 X8-20 X=-20 X@-30',
	'XC-20 XG-20 XN-10 XO-20 XQ-20 X–-20 X—-20 Y&-130 Y+-80 Y,-150 Y--80 Y.-150 Y/-120 Y0-40',
	'Y4-100 Y6-40 Y8-30 Y:-20 Y;-20 Y=-80 YA-130 YC-40 YG-40 YJ-180 YM-80 YN-30 YO-40 YQ-40',
	'YS-20 Y_-50 Y…-150 Y–-80 Y—-80 Z&-20 Z+-60 Z--60 Z0-10 Z6-10 Z=-60 ZC-10 ZG-10 ZO-10',
	'ZQ-10 ZS-10 ZV-10 ZY-10 Z–-60 Z—-60 [4-30 [8-20 \\0-20 \\3-20 \\4-20 \\6-20 \\7-110',
	'\\8-10 \\@-30 \\C-20 \\G-20 \\O-20 \\Q-20 \\T-110 \\U-30 \\V-120 \\W-90 \\Y-120 \\Z-20',
	'_T-60 _V-50 _W-50 _Y-50 {4-30 {8-20 ‘0-20 ‘4-70 ‘6-20 ‘A-80 ‘C-20 ‘G-20 ‘J-210 ‘M-30',
	'‘O-20 ‘Q-20 ’0-20 ’4-70 ’6-20 ’A-80 ’C-20 ’G-20 ’J-210 ’M-30 ’O-20 ’Q-20 “0-20 “4-70',
	'“6-20 “A-80 “C-20 “G-20 “J-210 “M-30 “O-20 “Q-20 ”0-20 ”4-70 ”6-20 ”A-80 ”C-20 ”G-20',
	'”J-210 ”M-30 ”O-20 ”Q-20 …0-30 …4-60 …5-20 …6-30 …7-80 …8-30 …9-20 …C-30 …G-30 …O-30',
	'…Q-30 …T-90 …V-160 …W-130 …Y-230 –1-60 –2-20 –3-20 –7-120 –A-20 –J-70 –S-40 –T-110 –V-60',
	'–W-30 –X-20 –Y-80 –Z-20 —1-60 —2-20 —3-20 —7-120 —A-20 —J-70 —S-40 —T-110 —V-60 —W-30',
	'—X-20 —Y-80 —Z-20'
].join(' ');
const kerning = new Map(KERNING.split(' ').map((entry) => [entry.slice(0, 2), +entry.slice(2)]));

/** Measures a run of text in the card's message font. */
export type Measure = (text: string) => number;

/** Formula1 Regular 24px widths, with kerning. Characters outside the table get an average width. */
export const tableMeasure: Measure = (text) => {
	let width = 0;
	let previous = '';
	for (const ch of text) {
		width += (advances.get(ch) ?? 17) + ((kerning.get(previous + ch) ?? 0) * 24) / 1000;
		previous = ch;
	}
	return width;
};

/** Wraps at spaces like `overflow-wrap: break-word`, splitting words wider than a line. */
function wrap(text: string, width: number, measure: Measure): string[] {
	const lines: string[] = [];
	let line = '';
	for (const word of text.split(' ')) {
		const next = line === '' ? word : `${line} ${word}`;
		if (measure(next) <= width) {
			line = next;
		} else {
			if (line !== '') {
				lines.push(line);
			}
			let rest = [...word];
			while (measure(rest.join('')) > width) {
				let end = rest.length - 1;
				while (end > 1 && measure(rest.slice(0, end).join('')) > width) {
					end--;
				}
				lines.push(rest.slice(0, end).join(''));
				rest = rest.slice(end);
			}
			line = rest.join('');
		}
	}
	lines.push(line);
	return lines;
}

/** Each message quoted, uppercased and wrapped to the width, with the number of lines in all. */
export function wrapMessages(messages: Message[], width: number, measure: Measure) {
	const laid = messages.map((message) => ({
		...message,
		lines: wrap(`"${message.text}"`.toUpperCase(), width, measure)
	}));
	return { laid, lineCount: laid.reduce((count, message) => count + message.lines.length, 0) };
}

/** The app's Formula1 face, as declared in static/fonts.css. */
export const CARD_FONT = '"Formula1"';

const logos = new Map<string, Promise<HTMLImageElement | undefined>>();

/** Loads these fonts and the team logo the card draws with. */
export function loadRadioBoxAssets(
	driver: Driver,
	faces: string[]
): Promise<HTMLImageElement | undefined> {
	const fonts = Promise.all(faces.map((face) => document.fonts.load(face)));
	const url = driver.team.logo;
	let logo = logos.get(url);
	if (logo == null) {
		const image = new Image();
		image.src = url;
		logo = image.decode().then(
			() => image,
			() => {
				logos.delete(url); // Let the next draw try again.
				return undefined;
			}
		);
		logos.set(url, logo);
	}
	return Promise.all([fonts, logo]).then(([, image]) => image);
}

export function hexToRgb(hex: string): [number, number, number] {
	const n = parseInt(hex.slice(1), 16);
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function withAlpha(hex: string, alpha: number): string {
	return `rgb(${hexToRgb(hex).join(' ')} / ${alpha})`;
}

/** Draws text centred vertically on `middle` as a line box of its font size would. */
export function fillText(
	ctx: CanvasRenderingContext2D,
	text: string,
	x: number,
	middle: number,
	align: 'left' | 'right' | 'center'
): void {
	const metrics = ctx.measureText(text);
	const ascent = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent;
	const descent = metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent;
	const left =
		align === 'right' ? x - metrics.width : align === 'center' ? x - metrics.width / 2 : x;
	ctx.fillText(text, left, middle + (ascent - descent) / 2);
}
