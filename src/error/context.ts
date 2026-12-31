
import Defaults from '../defaults';
import type {ErrorContextData} from './context/data';

/**
 * @category Errors
 */
export class ErrorContext<RootT extends string, PathT extends string> {
	public readonly root: RootT | string;
	public readonly path: PathT[];

	constructor(root: RootT, ...path: PathT[]) {
		if (root === undefined || root == null) {
			this.root = Defaults.ErrorCode.Root;
		} else {
			this.root = root;
		}

		this.path = Array.isArray(path) ? path : [path];
	}

	public toData(): ErrorContextData {
		return {
			root: this.root,
			path: this.path
		};
	}
}
