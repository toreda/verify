import type {TestSet} from '../set';

export class TestSetHarness<ValueT, ResultT> {
	public run(set: TestSet<ValueT, ResultT>): void {
		if (!set) {
			return;
		}
	}
}
