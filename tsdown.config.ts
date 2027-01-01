import {defineConfig} from 'tsdown';

export default defineConfig({
	entry: ['src/index.ts'],
	format: ['cjs', 'esm'],
	dts: true,
	// No source maps: with the source embedded, they were over half the package. The output isn't
	// minified and keeps names, so stack traces already point at readable code.
	sourcemap: false,
	clean: true,
	target: 'es2022',
	outDir: 'dist',
	deps: {
		// Runtime imports of other Toreda packages are resolved from the
		// consumer's node_modules rather than bundled, so one copy is shared.
		neverBundle: [/^@toreda\//],
		// Types from @toreda/shared-types are inlined into the declaration
		// files, so consumers don't need the package installed. dts needs its
		// own neverBundle: otherwise the pattern above applies to it too.
		dts: {
			neverBundle: [/^@toreda\/(?!shared-types(?:\/|$))/],
			alwaysBundle: ['@toreda/shared-types']
		}
	}
});
