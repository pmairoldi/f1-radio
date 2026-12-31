import { describe, expect, it } from 'vitest';
import { radioBoxHeight } from './draw-radio-box';

// Heights of the HTML card this replaces, as the browser laid it out.
describe('radioBoxHeight', () => {
	it('fits one line per short message', () => {
		expect(
			radioBoxHeight([
				{ type: 'team', text: 'Stay out.' },
				{ type: 'driver', text: 'Why?!' }
			])
		).toBeCloseTo(311.6);
	});

	it('kerns letters, so lines fit as many words as the browser fits', () => {
		// "OK, I THINK THAT’S" only fits on one line with kerning: 2 lines, then 7.
		expect(
			radioBoxHeight([
				{ type: 'team', text: 'OK, I think that’s it. That’s P1, Max.' },
				{
					type: 'driver',
					text: 'LOL. But what happened to the others? Mate, this was terrible. I mean, I’ll take it. But… yeah, ha!'
				}
			])
		).toBeCloseTo(513.2);
	});
});
