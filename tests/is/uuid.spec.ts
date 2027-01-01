import {isUuid} from '../../src/is/uuid';

describe('isUuid', () => {
	it.each([
		'123e4567-e89b-12d3-a456-426614174000',
		'123E4567-E89B-12D3-A456-426614174000',
		'f47ac10b-58cc-4372-a567-0e02b2c3d479',
		'01890a5d-ac96-774b-bcce-b302099a8057',
		'a0eebc99-9c0b-8ef8-bb6d-6bb9bd380a11',
		'00000000-0000-0000-0000-000000000000',
		'ffffffff-ffff-ffff-ffff-ffffffffffff',
		'FFFFFFFF-FFFF-FFFF-FFFF-FFFFFFFFFFFF'
	])(`should return true for %s`, (value) => {
		expect(isUuid(value)).toBe(true);
	});

	it.each([
		'',
		'123e4567e89b12d3a456426614174000',
		'{123e4567-e89b-12d3-a456-426614174000}',
		'urn:uuid:123e4567-e89b-12d3-a456-426614174000',
		' 123e4567-e89b-12d3-a456-426614174000',
		'123e4567-e89b-02d3-a456-426614174000',
		'123e4567-e89b-92d3-a456-426614174000',
		'123e4567-e89b-12d3-c456-426614174000',
		'123e4567-e89b-12d3-a456-42661417400g',
		'123e4567-e89b-12d3-a456-4266141740000'
	])(`should return false for %j`, (value) => {
		expect(isUuid(value)).toBe(false);
	});

	it(`should return false for values that aren't strings`, () => {
		for (const value of [undefined, null, 1, {}]) {
			expect(isUuid(value)).toBe(false);
		}
	});
});
