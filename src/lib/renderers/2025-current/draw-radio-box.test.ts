import { describe, expect, it } from 'vitest';
import { radioBoxHeight } from './draw-radio-box';

// Heights of the HTML card these replace, as the browser laid them out.
describe('radioBoxHeight', () => {
	it('fits one line per short message', () => {
		expect(
			radioBoxHeight([
				{ type: 'driver', text: 'Box box box' },
				{ type: 'team', text: 'Copy that' }
			])
		).toBeCloseTo(317.6);
	});

	it('wraps long messages at spaces and splits words wider than a line', () => {
		// 4 lines, 2 lines, then the long word split over 2 lines.
		expect(
			radioBoxHeight([
				{ type: 'driver', text: 'The tyres are completely gone, I cannot keep this pace' },
				{ type: 'team', text: 'Understood, box this lap' },
				{ type: 'driver', text: 'SUPERCALIFRAGILISTICEXPIALIDOCIOUS' }
			])
		).toBeCloseTo(506.4);
	});
});
