export type ToCamelCase<
	KebabCaseString extends string
> =
	KebabCaseString extends ''
		? ''
	: KebabCaseString extends `-${infer Rest}`
		? ToCamelCase<Rest>
	: KebabCaseString extends `${infer Head}-${infer Rest}`
    ? `${Lowercase<Head>}${Capitalize<ToCamelCase<Rest>>}`
    : Lowercase<KebabCaseString>;
