import {Ruleset} from '../src';

// In your project, import from '@toreda/verify'.

const percent = new Ruleset<number>();
const value = percent.value();
percent.add(value.is.an.int().and.is.greaterThanOrEqualTo(0).and.is.lessThanOrEqualTo(100));

for (const input of [42, 150, 2.5]) {
	const result = percent.verify(input);

	if (result.ok) {
		console.log(`${result.data} is a valid percent`);
	} else {
		console.log(result.report.failedMatchers);
	}
}
// 42 is a valid percent
// ['value (150) is <= 100']
// ['value (2.5) is an int']

const tags = new Ruleset<string[]>();
const list = tags.value();
tags.add(list.contains.atMost(5), list.contains.noneOf(['admin']));

console.log(tags.verify(['a', 'b']).ok); // true
console.log(tags.verify(['admin']).ok); // false
