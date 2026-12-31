import {type Infer, type Result, resultFail, resultOk, Ruleset, Schema} from '../src';

// In your project, import from '@toreda/verify'.

const text = new Ruleset<string>().value();

const addressSchema = new Schema({
	name: 'Address',
	fields: {
		street: 'string',
		zip: {types: 'string', rules: [text.has.length.equalTo(5)]}
	}
});

const userSchema = new Schema({
	name: 'User',
	fields: {
		id: 'string',
		email: 'email',
		age: 'uint?',
		tags: 'string[]',
		home: ['address', 'null'],
		role: {types: 'string?', defaultValue: 'member'}
	},
	custom: {
		schemas: {address: addressSchema},
		verifiers: {
			email: (value: unknown): Result<string> =>
				typeof value === 'string' && value.includes('@')
					? resultOk(value.toLowerCase())
					: resultFail('bad_email')
		}
	}
});

export type User = Infer<typeof userSchema>;

const valid = userSchema.verify({id: 'u1', email: 'Ana@Example.com', tags: [], home: null});
console.log(valid.data);
// {id: 'u1', email: 'ana@example.com', tags: [], home: null, role: 'member'}

const invalid = userSchema.verify({id: 'u1', email: 'a@b.c', tags: [], home: {street: 'Main', zip: '123'}});
if (!invalid.ok) {
	console.log(invalid.errorCode);
	// schemas:User.home.zip|ruleset_fail:[User.home.zip.length (123) has === 5]
	console.log(invalid.path);
	// ['home', 'zip']
}
