module.exports = {
	$schema: 'https://typedoc.org/schema.json',
	out: './docs',
	entryPoints: 'src/index.ts',
	tsconfig: './tsconfig.json',
	emit: 'docs',
	name: '@toreda/verify',
	pretty: true,
	categorizeByGroup: false,
	includeVersion: true,
	sort: 'alphabetical',
	excludePrivate: true,
	excludeInternal: true,
	githubPages: true,
	cacheBust: true,
	cleanOutputDir: true,
	alwaysCreateEntryPointModule: true,
	// Published to GitHub Pages by .github/workflows/docs.yml.
	hostedBaseUrl: 'https://toreda.github.io/verify/',
	useHostedBaseUrlForAbsoluteLinks: true
};
