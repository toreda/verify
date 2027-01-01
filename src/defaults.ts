/**
 * Global default values used when optional arguments are not provided.
 *
 * @category Global Default Values
 */
export default class Defaults {
	public static ErrorCode = {
		PathDelimiter: ':' as const,
		CodeToken: '|' as const,
		EmptyPath: [] as const,
		Root: '___' as const,
		Code: '___' as const
	} as const;

	public static Schema = {
		AllErrors: true as const,
		MaxErrors: 1000 as const,
		Strict: true as const,
		FailOnEmptyInputObject: false as const,
		FailOnEmptySchema: false as const,
		MinFieldCount: 0 as const,
		MaxFieldCount: 0 as const,
		MaxDepth: 256 as const
	} as const;
	public static Verifier = {
		ValueLabel: 'value' as const,
		MaxFails: 0 as const,
		MaxErrors: 0 as const
	} as const;

	public static Tracer = {
		PathSeparator: '.' as const,
		TargetObjName: '' as const,
		TargetPropName: '' as const,
		TargetPropValue: '' as const,
		/** Longest value or param included in messages. Longer ones are shortened. */
		MaxContentLength: 256 as const
	} as const;
}
