declare const brand: unique symbol;

/**
 * `BaseT` marked as verified as `NameT`, like `Branded<string, 'phone'>` for a string verified
 * as a phone number. A plain `BaseT` isn't assignable to it, so values must be verified before
 * they're used where a `Branded` type is expected. Branded values work anywhere a `BaseT` does.
 * Brands exist only at compile time.
 *
 * Schemas infer custom types as brands named after the type.
 *
 * @category Types
 */
export type Branded<BaseT, NameT extends string> = BaseT & {readonly [brand]: {readonly [K in NameT]: true}};

/**
 * `T` with brands on `number`, `string`, and `bigint` removed, like `number` for `Int` and
 * `string` for `Url` or `Branded<string, 'phone'>`. Literal types like `'admin'` are kept.
 *
 * @category Types
 */
export type Unbranded<T> = T extends number
	? WithoutBrand<T, number, 0>
	: T extends string
		? WithoutBrand<T, string, ''>
		: T extends bigint
			? WithoutBrand<T, bigint, 0n>
			: T;

/**
 * `BaseT` when `T` has keys a plain `PlainT` doesn't, which only brands add. Otherwise `T`, so
 * literal types like `5` and `'admin'` are kept.
 */
type WithoutBrand<T, BaseT, PlainT> = [Exclude<keyof T, keyof PlainT>] extends [never] ? T : BaseT;

/**
 * An absolute `http` or `https` URL, verified by `isUrl` or the schema type `url`.
 *
 * @category Types
 */
export type Url = Branded<string, 'url'>;

/**
 * An email address, verified by `isEmail` or the schema type `email`.
 *
 * @category Types
 */
export type Email = Branded<string, 'email'>;

/**
 * A UUID, verified by `isUuid` or the schema type `uuid`.
 *
 * @category Types
 */
export type Uuid = Branded<string, 'uuid'>;

/**
 * A `YYYY-MM-DD` date string, verified by `isIsoDate` or the schema type `isodate`.
 *
 * @category Types
 */
export type IsoDate = Branded<string, 'isodate'>;

/**
 * An RFC 3339 date and time string, verified by `isIsoDateTime` or the schema type
 * `isodatetime`.
 *
 * @category Types
 */
export type IsoDateTime = Branded<string, 'isodatetime'>;
