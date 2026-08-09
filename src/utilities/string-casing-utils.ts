type NormalizeSeparators<String extends string> =
	String extends `${infer LeftWord}-${infer RightWord}` ? NormalizeSeparators<`${LeftWord}_${RightWord}`> :
	String extends `${infer LeftWord} ${infer RightWord}` ? NormalizeSeparators<`${LeftWord}_${RightWord}`> :
	String extends `${infer LeftWord}.${infer RightWord}` ? NormalizeSeparators<`${LeftWord}_${RightWord}`> :
	String;

type InsertUnderscores<String extends string> =
	String extends Uppercase<String>
		? String
	: String extends `${infer First}${infer Second}${infer Rest}`
		? First extends Lowercase<First>
			? Second extends Uppercase<Second>
				? `${First}_${InsertUnderscores<`${Second}${Rest}`>}`
				: `${First}${InsertUnderscores<`${Second}${Rest}`>}`
			: First extends Uppercase<First>
				? Second extends Uppercase<Second>
					? Rest extends `${infer Third}${infer _Unused}`
						? Third extends Lowercase<Third>
							? `${First}_${InsertUnderscores<`${Second}${Rest}`>}`
							: `${First}${InsertUnderscores<`${Second}${Rest}`>}`
						: `${First}${InsertUnderscores<`${Second}${Rest}`>}`
					: `${First}${InsertUnderscores<`${Second}${Rest}`>}`
				: `${First}${InsertUnderscores<`${Second}${Rest}`>}`
		: String;

type TrimUnderscores<String extends string> =
	String extends `_${infer RightSide}` ? TrimUnderscores<RightSide> :
	String extends `${infer LeftSide}_` ? TrimUnderscores<LeftSide> :
	String;

type CollapseUnderscores<String extends string> =
	String extends `${infer LeftSide}__${infer RightSide}`
		? CollapseUnderscores<`${LeftSide}_${RightSide}`>
		: String;

export type UpperSnakeCase<String extends string> =
	Uppercase<
		TrimUnderscores<
			CollapseUnderscores<
				InsertUnderscores<NormalizeSeparators<String>>
			>
		>
	>;

export function toUpperSnakeCase<StringValue extends string>(stringValue: StringValue): UpperSnakeCase<StringValue> {
	return stringValue
		.replace(/[-\s.]+/g, '_')
		.replace(/([a-z0-9])([A-Z])/g, '$1_$2')
		.replace(/([A-Z])([A-Z][a-z])/g, '$1_$2')
		.replace(/_+/g, '_')
		.replace(/^_+|_+$/g, '')
		.toUpperCase() as UpperSnakeCase<StringValue>;
}
