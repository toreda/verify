import {type Result} from '../../result';
/**
 * @category Schema Custom Types
 */
export type CustomTypeVerifier<DataT> = (value?: unknown | null) => Result<DataT> | Promise<Result<DataT>>;
