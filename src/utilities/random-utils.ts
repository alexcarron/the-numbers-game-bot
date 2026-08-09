import { randomBytes, randomFillSync } from 'node:crypto';
import { isUnicodeCodePoint } from './string-checks-utils';

const UINT32_MAX_PLUS_ONE = 0x100000000;
const globalBuffer = new Uint32Array(1);

export const getRandomNumericUUID = () => {
	const buffer = randomBytes(8);
	const bigInt = BigInt('0x' + buffer.toString('hex'));
	return bigInt.toString();
};

export const getRandomUUID = () => {
	const buffer = randomBytes(16);
	return buffer.toString('hex');
};

export function getRandomInteger() {
	randomFillSync(globalBuffer);
	return globalBuffer[0];
}

export const getRandomNumber = (max: number = Number.MAX_SAFE_INTEGER) => {
	if (max <= 0 || max > Number.MAX_SAFE_INTEGER)
		throw new RangeError('max must be between 1 and Number.MAX_SAFE_INTEGER');

	const bytesNeeded = Math.ceil(Math.log2(max) / 8);
	const maxValue = Math.pow(256, bytesNeeded);

	let number;
	do {
		const buffer = randomBytes(bytesNeeded);
		number = 0;
		for (let index = 0; index < bytesNeeded; index++) {
			number = (number << 8) + buffer[index];
		}
	} while (number >= maxValue - (maxValue % max));

	return number % max;
};

export function getRandomNonZero(): number {
	const integerArray = new Uint32Array(1);
	let value = 0;
	do {
		crypto.getRandomValues(integerArray);
		value = integerArray[0];
	} while (value === 0);
	return value / UINT32_MAX_PLUS_ONE;
}

export function getRandom(): number {
	const arr = new Uint32Array(1);
	crypto.getRandomValues(arr);
	return arr[0] / UINT32_MAX_PLUS_ONE;
}

export function getRandomBoolean(probabilityOfTrue: number = 0.5): boolean {
	if (!Number.isFinite(probabilityOfTrue) || probabilityOfTrue < 0 || probabilityOfTrue > 1)
		throw new Error("p must be in [0,1]");
	if (probabilityOfTrue === 0) return false;
	if (probabilityOfTrue === 1) return true;
	return getRandom() < probabilityOfTrue;
}

export function chooseWithProbability<FirstType, SecondType>(
	probabilityOfFirst: number, first: FirstType, second: SecondType
): FirstType | SecondType {
	return getRandomBoolean(probabilityOfFirst) ? first : second;
}

export function chooseRandomly<FirstType, SecondType>(
	first: FirstType, second: SecondType
): FirstType | SecondType {
	return getRandomBoolean() ? first : second;
}

export function getSampleFromExponentialDistribution(expectedValue: number): number {
	if (!Number.isFinite(expectedValue) || expectedValue <= 0)
		throw new Error(`The expected value must be finite and greater than 0 (got ${expectedValue})`);
	return -expectedValue * Math.log(getRandomNonZero());
}

export function getSampleFromHeavyTailedDistribution(minimumValue: number, rarityOfLargerValues: number): number {
	if (rarityOfLargerValues <= 0)
		throw new Error(`The rarity of larger values must be greater than 0 (got ${rarityOfLargerValues})`);
	return minimumValue / Math.pow(getRandomNonZero(), 1 / rarityOfLargerValues);
}

export function getSampleFromTruncatedHeavyTailedDistribution(minimumValue: number, maximumValue: number, rarityOfLargerValues: number): number {
	if (rarityOfLargerValues <= 0)
		throw new Error(`The rarity of larger values must be greater than 0 (got ${rarityOfLargerValues})`);
	if (maximumValue <= minimumValue)
		throw new Error(`The maximum value must be greater than the minimum value (got ${maximumValue} <= ${minimumValue})`);
	const probabilityInTruncatedRange = 1 - Math.pow(minimumValue / maximumValue, rarityOfLargerValues);
	const randomNumInTruncatedRange = 1 - getRandom() * probabilityInTruncatedRange;
	return minimumValue / Math.pow(randomNumInTruncatedRange, 1 / rarityOfLargerValues);
}

export function getAnticipatedRandomNum({ expectedValue, minimumValue, maximumValue }: {
	expectedValue: number;
	minimumValue?: number;
	maximumValue?: number;
}): number {
	if (!Number.isFinite(expectedValue) || expectedValue <= 0)
		throw new Error(`expectedValue must be finite and greater than 0 (got ${expectedValue})`);

	if (minimumValue === undefined && maximumValue === undefined)
		return getSampleFromExponentialDistribution(expectedValue);

	if (minimumValue === undefined) minimumValue = Math.min(expectedValue, 1e-12);

	if (expectedValue <= minimumValue + 1e-12)
		throw new Error(`expectedValue must be strictly greater than minimumValue`);

	if (Math.abs(minimumValue) < 1e-12) return getSampleFromExponentialDistribution(expectedValue);

	const rarityOfLargerNumbers = expectedValue / (expectedValue - minimumValue);
	if (rarityOfLargerNumbers <= 1) throw new Error(`The expected value must be finite`);

	if (maximumValue !== undefined) {
		if (maximumValue <= minimumValue) return minimumValue;
		return getSampleFromTruncatedHeavyTailedDistribution(minimumValue, maximumValue, rarityOfLargerNumbers);
	}
	return getSampleFromHeavyTailedDistribution(minimumValue, rarityOfLargerNumbers);
}

export function getRandomElement<ElementType>(array: ElementType[]): ElementType {
	return array[Math.floor(getRandom() * array.length)];
}

export function getBetween(min: number, max: number) {
	const range = max - min + 1;
	return min + (getRandomInteger() % range);
}

export const getRandomNameUUID = () => {
	const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
	const NUM_LETTERS = 26;
	const length = getBetween(32, 128);
	const name: string[] = new Array(length);
	const acceptLimit = 256 - (256 % NUM_LETTERS);
	let numFilledLetters = 0;

	while (numFilledLetters < length) {
		const chunkSize = Math.max(16, length - numFilledLetters);
		const buffer = randomBytes(chunkSize);
		for (let index = 0; index < buffer.length && numFilledLetters < length; index++) {
			const randomByte = buffer[index];
			if (randomByte < acceptLimit) {
				name[numFilledLetters] = LETTERS[randomByte % NUM_LETTERS];
				numFilledLetters++;
			}
		}
	}

	name[0] = name[0].toUpperCase();
	return name.join('');
};

export function getRandomUnicodeUUID(length: number = 8): string {
	if (!Number.isInteger(length) || length <= 0) throw new RangeError('length must be a positive integer');

	const codepoints: number[] = [];
	let leftoverBuffer = Buffer.alloc(0);

	while (codepoints.length < length) {
		if (leftoverBuffer.length < 3) {
			const need = Math.max(32, (length - codepoints.length) * 3);
			leftoverBuffer = Buffer.concat([leftoverBuffer, randomBytes(need)]);
		}

		for (let index = 0; index + 2 < leftoverBuffer.length && codepoints.length < length; index += 3) {
			const codePoint = (leftoverBuffer[index] << 16) | (leftoverBuffer[index + 1] << 8) | leftoverBuffer[index + 2];
			if (codePoint <= 0x10FFFF && isUnicodeCodePoint(codePoint)) {
				codepoints.push(codePoint);
			} else {
				const mapped = codePoint % 0x110000;
				if (isUnicodeCodePoint(mapped)) codepoints.push(mapped);
			}
		}

		const consumedBytes = Math.floor(leftoverBuffer.length / 3) * 3;
		leftoverBuffer = leftoverBuffer.subarray(consumedBytes);
	}

	const parts: string[] = [];
	for (let index = 0; index < codepoints.length; index += 1024) {
		parts.push(String.fromCodePoint(...codepoints.slice(index, index + 1024)));
	}
	return parts.join('');
}
