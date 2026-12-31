
import {Fate} from '@toreda/fate';

/**
 * @category Schema Custom Types
 */
export type CustomTypeVerifier<DataT> = (value?: unknown | null) => Promise<Fate<DataT>>;
