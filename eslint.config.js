const toreda = require('@toreda/eslint-config');

module.exports = [
	{
		ignores: ['dist/', 'coverage/', 'docs/']
	},
	...toreda
];
