import { Collection } from "discord.js";
import { InvalidArgumentError } from "./error-utils";
import { isStringToUnknownRecord, isArray } from "./types/type-guards";

export const setNestedProperty = (
	object: Record<string, unknown>,
	propertyPath: string[],
	value: unknown
) => {
	if (typeof object !== 'object') throw new Error('Object must be an object.');
	if (!Array.isArray(propertyPath)) throw new Error('Property path must be an array.');
	if (propertyPath.length === 0) throw new Error('Property path must have at least one property.');

	const topLevelProperty = propertyPath[0];

	if (propertyPath.length <= 1) {
		object[topLevelProperty] = value;
		return;
	}

	if (object[topLevelProperty] === undefined) object[topLevelProperty] = {};

	if (!isStringToUnknownRecord(object[topLevelProperty])) {
		throw new InvalidArgumentError(`setNestedProperty: Value of property "${topLevelProperty}" is not an object.`);
	}

	setNestedProperty(object[topLevelProperty] as Record<string, unknown>, propertyPath.slice(1), value);
};

export const appendToNestedProperty = (
	object: Record<string, unknown>,
	propertyPath: string[],
	value: unknown
) => {
	if (typeof object !== 'object') throw new Error('Object must be an object.');
	if (!Array.isArray(propertyPath)) throw new Error('Property path must be an array.');
	if (propertyPath.length === 0) throw new Error('Property path must have at least one property.');

	const topLevelProperty = propertyPath[0];

	if (propertyPath.length === 1) {
		if (object[topLevelProperty]) {
			if (isArray(object[topLevelProperty]))
				(object[topLevelProperty] as unknown[]).push(value);
			else
				throw new InvalidArgumentError(`appendToNestedProperty: Value of property "${topLevelProperty}" is not an array.`);
		} else {
			object[topLevelProperty] = [value];
		}
		return;
	}

	if (object[topLevelProperty] === undefined) object[topLevelProperty] = {};

	if (!isStringToUnknownRecord(object[topLevelProperty])) {
		throw new InvalidArgumentError(`appendToNestedProperty: Value of property "${topLevelProperty}" is not an object.`);
	}

	appendToNestedProperty(object[topLevelProperty] as Record<string, unknown>, propertyPath.slice(1), value);
};

export const swapArrayElements = (array: unknown[], index1: number, index2: number) => {
	const valueOfIndex1 = array[index1];
	array[index1] = array[index2];
	array[index2] = valueOfIndex1;
};

export const getShuffledArray = <ElementType>(array: ElementType[]): ElementType[] => {
	if (!Array.isArray(array)) throw new Error('Given value must be an array.');

	const arrayCopy: ElementType[] = [...array];
	let currentIndex = arrayCopy.length;

	while (currentIndex !== 0) {
		const randomIndex = Math.floor(Math.random() * currentIndex);
		currentIndex--;
		swapArrayElements(arrayCopy, currentIndex, randomIndex);
	}

	return arrayCopy;
};

export const arraysHaveSameElements = (...arrays: unknown[][]): boolean => {
	if (arrays.length < 2) throw new Error('At least two arrays must be passed.');
	if (arrays.some(array => !Array.isArray(array))) throw new Error('All arguments must be arrays.');

	const firstArray = arrays[0];
	if (arrays.some(array => array.length !== firstArray.length)) return false;

	const elementToNumOccurances = new Map<unknown, number>();
	for (const element of firstArray) {
		elementToNumOccurances.set(element, (elementToNumOccurances.get(element) || 0) + 1);
	}

	for (const otherArray of arrays.slice(1)) {
		const copy = new Map(elementToNumOccurances);
		for (const element of otherArray) {
			if (!copy.has(element)) return false;
			const count = copy.get(element)!;
			copy.set(element, count - 1);
			if (copy.get(element) === 0) copy.delete(element);
		}
		return copy.size === 0;
	}

	return true;
};

export const getRandomElement = <ElementType>(array: ElementType[]): ElementType => {
	if (!Array.isArray(array)) throw new Error(`Given value must be an array. Received: ${typeof array}`);
	if (array.length === 0) throw new Error('Array must have at least one element.');
	return array[Math.floor(Math.random() * array.length)];
};

export const getCharacterDifferences = (originalString: string, differentString: string) => {
	if (typeof originalString !== 'string' || typeof differentString !== 'string') {
		throw new TypeError('Both the original and modified strings arguments must be strings.');
	}

	const sortedOriginalString = [...originalString].sort();
	const sortedModifiedString = [...differentString].sort();

	let originalCharacterIndex = 0;
	let newCharacterIndex = 0;
	const missingCharacters: string[] = [];
	const extraCharacters: string[] = [];

	let charactersLeftToCompare = true;
	while (charactersLeftToCompare) {
		if (originalCharacterIndex >= sortedOriginalString.length) {
			extraCharacters.push(...sortedModifiedString.slice(newCharacterIndex));
			charactersLeftToCompare = false;
		} else if (newCharacterIndex >= sortedModifiedString.length) {
			missingCharacters.push(...sortedOriginalString.slice(originalCharacterIndex));
			charactersLeftToCompare = false;
		} else {
			const originalCharacter = sortedOriginalString[originalCharacterIndex];
			const newCharacter = sortedModifiedString[newCharacterIndex];

			if (originalCharacter === newCharacter) {
				originalCharacterIndex++;
				newCharacterIndex++;
			} else if (newCharacter < originalCharacter) {
				newCharacterIndex++;
				extraCharacters.push(newCharacter);
			} else {
				originalCharacterIndex++;
				missingCharacters.push(originalCharacter);
			}
		}
	}

	return { missingCharacters, extraCharacters };
};

export function discordCollectionToArray<KeyType, ValueType>(
	collection: Collection<KeyType, ValueType>
): ValueType[] {
	return Array.from(collection.values());
}

export const getRandomWeightedElement = (elementToWeight: Record<string, number>): string => {
	if (typeof elementToWeight !== 'object') throw new Error('getRandomWeightedElement: elementToWeight must be an object.');

	const elementToWeightEntries = Object.entries(elementToWeight);
	const totalWeight = elementToWeightEntries.reduce((accumulatedWeight, [, weight]) => {
		if (typeof weight !== 'number' || weight < 0) throw new Error(`getRandomWeightedElement: Invalid weight: ${weight}`);
		return accumulatedWeight + weight;
	}, 0);

	if (totalWeight <= 0) throw new Error('getRandomWeightedElement: total weight must be > 0');

	const randomWeight = Math.random() * totalWeight;
	let cumulativeWeight = 0;

	for (const [element, weight] of elementToWeightEntries) {
		cumulativeWeight += weight;
		if (randomWeight < cumulativeWeight) return element;
	}

	throw new Error('getRandomWeightedElement failed: no element selected.');
};

export function mapToObject<
	ItemType,
	ObjectType extends Record<string, unknown>
>(
	array: readonly ItemType[],
	getPropertyFromItem: (item: ItemType) => ObjectType
): ObjectType {
	const result = array.reduce<Partial<ObjectType>>(
		(object: Partial<ObjectType>, item: ItemType) => {
			const property = getPropertyFromItem(item);
			for (const key of Object.keys(property)) {
				if (key in object) {
					throw new InvalidArgumentError(
						`mapToObject: The given getPropertyFromItem function must return an object with unique keys. Duplicate key: ${key}`
					);
				}
			}
			return Object.assign(object, property);
		},
		{}
	);
	return result as ObjectType;
}

export function toPropertyValues<
	SpecificObjects extends Record<string, unknown>[],
	PropertyName extends keyof SpecificObjects[number]
>(object: SpecificObjects, propertyName: PropertyName) {
	return object.map(obj => obj[propertyName as string]) as any;
}

export function toDefinedPropertyValues<
	SpecificObjects extends Record<string, unknown>[],
	PropertyName extends keyof SpecificObjects[number]
>(object: SpecificObjects, propertyName: PropertyName) {
	return object
		.map(obj => obj[propertyName as string])
		.filter(value => value !== undefined) as any;
}

export function sortByAscendingProperty<
	ObjectType extends Record<string, unknown>,
	PropertyName extends keyof ObjectType
>(object: ObjectType[], propertyName: PropertyName): ObjectType[] {
	return [...object].sort((a, b) => {
		const v1 = a[propertyName];
		const v2 = b[propertyName];
		if (v1 === v2) return 0;
		if (v1 == null) return 1;
		if (v2 == null) return -1;
		return (v1 as any) > (v2 as any) ? 1 : -1;
	});
}

export function sortByDescendingProperty<
	ObjectType extends Record<string, unknown>,
	PropertyName extends keyof ObjectType
>(object: ObjectType[], propertyName: PropertyName): ObjectType[] {
	return [...object].sort((a, b) => {
		const v1 = a[propertyName];
		const v2 = b[propertyName];
		if (v1 === v2) return 0;
		if (v1 == null) return 1;
		if (v2 == null) return -1;
		return (v1 as any) < (v2 as any) ? 1 : -1;
	});
}

export function addToArrayMap<KeyType, ItemType>(
	map: Map<KeyType, ItemType[]>,
	key: KeyType,
	item: ItemType
) {
	let arrayValue = map.get(key);
	if (arrayValue === undefined) {
		arrayValue = [];
		map.set(key, arrayValue);
	}
	arrayValue.push(item);
}
