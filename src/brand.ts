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
 * An absolute `http` or `https` URL, verified by `isUrl` or the schema type `url`.
 *
 * @category Types
 */
export type Url = Branded<string, 'url'>;
