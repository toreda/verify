import {matcherMkId} from '../../../src/matcher/mk/id';
import {Statement} from '../../../src/statement';
import {Tracer} from '../../../src/tracer';

describe('matcher ids', () => {
	const data = (invertResult?: boolean) => ({
		fn: async () => true,
		name: 'gt',
		flags: {invertResult},
		tracer: new Tracer()
	});

	it(`should combine the position and name`, () => {
		expect(matcherMkId(3, data(false))).toBe('3 gt ');
	});

	it(`should mark inverted matchers`, () => {
		expect(matcherMkId(0, data(true))).toBe('0 gt ^');
	});

	it(`should give each statement matcher the next position, and start over after reset`, () => {
		const stmt = new Statement();

		expect(stmt.nextMatcherSlotId()).toBe(0);
		expect(stmt.nextMatcherSlotId()).toBe(1);
		expect(stmt.nextMatcherSlotId()).toBe(2);
		stmt.reset();
		expect(stmt.nextMatcherSlotId()).toBe(0);
	});

	it(`should store the id as a string on added matchers`, () => {
		const stmt = new Statement();
		stmt.addMatcher(data());
		stmt.addMatcher(data(true));

		expect(stmt.matchers.map((m) => m.id)).toEqual(['0 gt ', '1 gt ^']);
	});
});
