import { inspect } from "util";

export function isString(value: unknown): value is string {
	return typeof value === "string";
}

export function isNumber(value: unknown): value is number {
	return typeof value === "number";
}

export function isBigInt(value: unknown): value is bigint {
	return typeof value === "bigint";
}

export function isNumberOrBigInt(value: unknown): value is number | bigint {
	return isNumber(value) || isBigInt(value);
}

export function isBoolean(value: unknown): value is boolean {
	return typeof value === "boolean";
}

export function isBigint(value: unknown): value is bigint {
	return typeof value === "bigint";
}

export function isSymbol(value: unknown): value is symbol {
	return typeof value === "symbol";
}

export function isNull(value: unknown): value is null {
	return value === null;
}

export function isUndefined(value: unknown): value is undefined {
	return value === undefined;
}

export function isDefined<TypeOrUndefined>(
	value: TypeOrUndefined
): value is Exclude<TypeOrUndefined, undefined> {
	return !isUndefined(value);
}

export function isNullable<TypeOrNullOrUndefined extends null | undefined | unknown>(
	value: TypeOrNullOrUndefined
): value is TypeOrNullOrUndefined & (null | undefined) {
	return isNull(value) || isUndefined(value);
}

export function isNotNullable<TypeOrNullOrUndefined>(
	value: TypeOrNullOrUndefined
): value is Exclude<TypeOrNullOrUndefined, null | undefined> {
	return !isNull(value) && !isUndefined(value);
}

export function isPrimitive(
	value: unknown
): value is string | number | boolean | bigint | symbol | null | undefined {
	return (
		isString(value) ||
		isNumber(value) ||
		isBoolean(value) ||
		isBigint(value) ||
		isSymbol(value) ||
		isNull(value) ||
		isUndefined(value)
	);
}

export function isArray(value: unknown): value is unknown[] {
	return Array.isArray(value);
}

export function isStrings(value: unknown): value is string[] {
	return isArray(value) && value.every(value => isString(value));
}

export function isArrayOfOneObject(value: unknown): value is [object] {
	return isArray(value) && value.length === 1 && isObject(value[0]);
}

export function isObject(value: unknown): value is object {
	if (typeof value !== "object") return false;
	if (value === null) return false;
	return true;
}

export function isStringToUnknownRecord(
	value: unknown
): value is Record<string, unknown> {
	if (!isObject(value)) return false;
	return Object.keys(value).every(key => isString(key));
}

export function isStringToStringRecord(
	value: unknown
): value is Record<string, string> {
	if (!isStringToUnknownRecord(value)) return false;
	return Object.values(value).every(value => isString(value));
}

export function isStringToStringsRecord(
	value: unknown
): value is Record<string, string[]> {
	if (!isStringToUnknownRecord(value)) return false;
	return Object.values(value).every(value => isStrings(value));
}

export function isStringToNumberRecord(
	value: unknown
): value is Record<string, number> {
	if (!isStringToUnknownRecord(value)) return false;
	return Object.values(value).every(value => isNumber(value));
}

export function hasProperty<
	ObjectType,
	KeyType extends string | number | symbol
>(
	object: ObjectType,
	key: KeyType
): object is ObjectType extends object
	? ObjectType & Record<KeyType, unknown>
	: never
{
	return isObject(object) && key in object;
}

export function isError(value: unknown): value is Error {
	return value instanceof Error;
}

export function isFunction(
	value: unknown
): value is (...args: unknown[]) => unknown {
	return typeof value === "function";
}

export function throwIfNot<ExpectedType>(
	isType: (value: unknown) => value is ExpectedType,
	customError?: Error
) {
	return function throwIfValueIsNotType(value: unknown): asserts value is ExpectedType {
		if (!isType(value)) {
			if (customError !== undefined) throw customError;

			const guardName = isType.name || null;
			const valueString = inspect(value, { depth: 5, colors: true, compact: false });
			const actualType = typeof value;
			const guardNamePart = guardName ? ` in ${guardName}` : '';

			throw new Error(
				`Type check failed${guardNamePart}.` +
				` Received: ${valueString} (typeof ${actualType})`
			);
		}
	};
}

export function throwIfThisIsNot<
	ThisType,
	ExpectedType extends ThisType
>(
	isThisType: (this: ThisType) => this is ExpectedType,
	customError?: Error
) {
	const isType = (value: unknown): value is ExpectedType =>
		isThisType.call(value as ThisType) as boolean;
	return throwIfNot(isType, customError);
}
