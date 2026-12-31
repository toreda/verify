import {type LogLike} from '@toreda/shared-types';

/**
 * Silent logger for tests. Each method is a `jest.fn()`, so calls can be checked with
 * `expect(log.error).toHaveBeenCalled()`.
 */
export function mockLog(): LogLike {
	return {
		error: jest.fn(),
		warn: jest.fn(),
		info: jest.fn(),
		debug: jest.fn(),
		trace: jest.fn()
	};
}
