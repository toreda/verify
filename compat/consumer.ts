// Type-checked in CI against the oldest supported TypeScript version, through the built package.
// Each assertion fails to compile if inference widens, like an enum field inferred as `string`.
import {
	Ruleset,
	Schema,
	isPositiveInt,
	type Branded,
	type Infer,
	type Int,
	type InferInput,
	type UInt
} from '@toreda/verify';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
function expectType<T extends true>(): T {
	return true as T;
}

const text = new Ruleset<string>().value();

const userSchema = new Schema({
	name: 'User',
	fields: {
		id: 'string',
		age: 'uint?',
		email: 'string | null',
		phone: 'phone?',
		role: {types: 'role?', defaultValue: 'member'},
		tags: {types: 'string[]', rules: [text.has.length.lessThanOrEqualTo(20)]},
		home: {types: 'object?', fields: {zip: 'string'}},
		point: {types: 'array', items: ['int', 'int']},
		payment: {
			types: 'object',
			discriminator: 'kind',
			variants: {card: {fields: {cvc: 'string'}}, bank: {fields: {iban: 'string'}}}
		}
	},
	custom: {
		enums: {role: ['admin', 'member']},
		types: {phone: {base: 'string', rules: [text.matches.pattern(/^\+?[0-9]{7,15}$/)]}}
	}
});

type User = Infer<typeof userSchema>;

expectType<Equal<User['role'], 'admin' | 'member'>>();
expectType<Equal<User['age'], UInt | undefined>>();
expectType<Equal<User['email'], string | null>>();
expectType<Equal<User['phone'], Branded<string, 'phone'> | undefined>>();
expectType<Equal<User['tags'], string[]>>();
expectType<Equal<User['home'], {zip: string} | undefined>>();
expectType<Equal<User['payment'], {kind: 'card'; cvc: string} | {kind: 'bank'; iban: string}>>();
expectType<Equal<InferInput<typeof userSchema>['role'], 'admin' | 'member' | undefined>>();

const node = new Schema({name: 'Node', fields: {label: 'string', kids: 'self[]?'}});
type Node = {label: string; kids?: Node[]};
expectType<Equal<Infer<typeof node>, Node>>();
void node.verify({label: 'a'});

// @ts-expect-error misspelled type name
new Schema({name: 'Typo', fields: {a: 'strng'}});

const percent = new Ruleset('int');
const value = percent.value();
percent.add(value.is.greaterThanOrEqualTo(0).and.is.lessThanOrEqualTo(100).and.is.not.equalTo(13));

// @ts-expect-error number matcher on a string ruleset
text.is.greaterThan(5);

const result = percent.verify(50);
if (result.ok) {
	expectType<Equal<typeof result.data, Int>>();
}

const input: unknown = 5;
if (isPositiveInt(input)) {
	const n: number = input;
	void n;
}

void userSchema['~standard'].validate({});
