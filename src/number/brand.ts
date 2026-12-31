/**
 * Branded number types returned by number type guards. A brand marks a `number` that passed a
 * check, so a `false` result doesn't narrow a `number` to `never`: plain `number` isn't
 * assignable to a brand. Brands exist only at compile time.
 *
 * Each brand is assignable to the brands it's nested in, and all of them to `number`:
 * `PrimeInt` -> `PositiveInt` -> `UInt` -> `Int` -> `FiniteNumber` -> `ComparableNumber` ->
 * `number`, and `NegativeInt` -> `Int`.
 */

declare const comparableBrand: unique symbol;
declare const finiteBrand: unique symbol;
declare const intBrand: unique symbol;
declare const uintBrand: unique symbol;
declare const positiveIntBrand: unique symbol;
declare const negativeIntBrand: unique symbol;
declare const primeIntBrand: unique symbol;

/**
 * A number other than `NaN`. Can be `Infinity` or `-Infinity`, which are valid comparison limits.
 *
 * @category Number Types
 */
export type ComparableNumber = number & {readonly [comparableBrand]: true};

/**
 * A usable number: finite, and not `NaN`.
 *
 * @category Number Types
 */
export type FiniteNumber = ComparableNumber & {readonly [finiteBrand]: true};

/**
 * A finite integer.
 *
 * @category Number Types
 */
export type Int = FiniteNumber & {readonly [intBrand]: true};

/**
 * An integer that is `0` or greater.
 *
 * @category Number Types
 */
export type UInt = Int & {readonly [uintBrand]: true};

/**
 * An integer greater than `0`.
 *
 * @category Number Types
 */
export type PositiveInt = UInt & {readonly [positiveIntBrand]: true};

/**
 * An integer less than `0`.
 *
 * @category Number Types
 */
export type NegativeInt = Int & {readonly [negativeIntBrand]: true};

/**
 * A prime integer.
 *
 * @category Number Types
 */
export type PrimeInt = PositiveInt & {readonly [primeIntBrand]: true};
