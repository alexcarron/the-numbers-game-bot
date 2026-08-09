import { UpperSnakeCase, toUpperSnakeCase } from './string-casing-utils';
import { Expand } from './types/generic-types';

export function toEnumFromStrings<EnumValues extends string>(enumValues: EnumValues[]): {
	[EnumValue in EnumValues as UpperSnakeCase<EnumValue>]: EnumValue
}

export function toEnumFromStrings<EnumValues extends string>(...enumValues: EnumValues[]): {
	[EnumValue in EnumValues as UpperSnakeCase<EnumValue>]: EnumValue
}

export function toEnumFromStrings<EnumValues extends string>(...enumValues: EnumValues[] | [EnumValues]): {
	[EnumValue in EnumValues as UpperSnakeCase<EnumValue>]: EnumValue
} {
	if (Array.isArray(enumValues[0])) enumValues = enumValues[0];

	return Object.freeze(
		enumValues.reduce(
			(enumObject, enumValue) => ({
				...enumObject,
				[toUpperSnakeCase(enumValue)]: enumValue
			}),
			{} as any
		)
	);
}

export type EnumObject = Record<string, string>;

export type KeysOfEnum<Enum extends Record<string, string>> = keyof Enum;

export type ValuesOf<Enum extends EnumObject> = Enum[KeysOfEnum<Enum>];

export function isInEnum<Enum extends EnumObject>(enumObject: Enum, value: string): value is ValuesOf<Enum> {
	return Object.values(enumObject).includes(value);
}

export function isKeyInEnum<Enum extends EnumObject>(
	enumObject: Enum,
	key: string | number | symbol
): key is KeysOfEnum<Enum> {
	return Object.keys(enumObject).includes(key as any);
}

export type EnumifyObjects<
	SpecificObjects extends readonly Record<string, any>[],
	EnumKeyProperty extends keyof SpecificObjects[number] & string
> = Expand<{
	[Key in SpecificObjects[number][EnumKeyProperty] as UpperSnakeCase<Extract<Key, string>>]:
		Extract<SpecificObjects[number], Record<EnumKeyProperty, Key>>
}>;

export function toEnumFromObjects<
	SpecificObjects extends readonly Record<string, any>[],
	EnumKeyProperty extends keyof SpecificObjects[number] & string
>(
	objects: SpecificObjects,
	propertyForEnumKey: EnumKeyProperty
): EnumifyObjects<SpecificObjects, EnumKeyProperty> {
	return objects.reduce(
		(enumObject, object) => ({
			...enumObject,
			[toUpperSnakeCase(object[propertyForEnumKey])]: object
		}),
		{} as any
	);
}
