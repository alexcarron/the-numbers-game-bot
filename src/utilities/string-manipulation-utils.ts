import { getCharacterDifferences } from "./data-structure-utils";
import { getMondayOfThisWeek, getSundayOfThisWeek } from "./date-time-utils";
import { InvalidArgumentError } from "./error-utils";
import { getCharacterCounts } from "./string-checks-utils";
import { ToCamelCase } from './types/casing-types';

export const toTitleCase = (string: string): string =>
	string.replace(/\w\S*/g, (word) =>
		word.charAt(0).toUpperCase() + word.substr(1).toLowerCase()
	);

export function toCamelFromKebabCase<SpecificString extends string>(
	kebabCaseString: SpecificString
): ToCamelCase<SpecificString>;

export function toCamelFromKebabCase(kebabCaseString: string): string {
	if (kebabCaseString === '') return '';
	const parts = kebabCaseString.split('-').filter(Boolean);
	if (parts.length === 0) return '';
	const head = parts[0].toLowerCase();
	const rest = parts.slice(1).map(part => {
		const lower = part.toLowerCase();
		return lower.length === 0 ? '' : lower[0].toUpperCase() + lower.slice(1);
	}).join('');
	return (head + rest) as any;
}

export function toIdentifierSegments(string: string): string[] {
	if (string.trim() === "") return [];
	string = string.replace(/[^a-zA-Z0-9\s-_.]/g, "");
	const normalizedString = string
		.replace(/[._-]+/g, " ")
		.replace(/([a-z])([A-Z])/g, "$1 $2")
		.replace(/([A-Z])([A-Z][a-z])/g, "$1 $2");
	const words = normalizedString.trim().toLowerCase().split(/\s+/);
	if (words.length === 0) return [];
	return words;
}

export function toCamelCase(string: string): string {
	const words = toIdentifierSegments(string);
	if (words.length === 0) return "";
	const [firstWord, ...remainingWords] = words;
	return [firstWord, ...remainingWords.map(capitalizeFirstLetter)].join("");
}

export function toPascalCase(string: string): string {
	return capitalizeFirstLetter(toCamelCase(string));
}

export function toKebabCase(string: string): string {
	const words = toIdentifierSegments(string);
	if (words.length === 0) return "";
	return words.join("-");
}

export const createTextProgressBar = (currentValue: number, totalValue: number, characterSize: number): string => {
	if (typeof currentValue !== 'number') throw new Error('currentValue must be a number.');
	if (typeof totalValue !== 'number') throw new Error('totalValue must be a number.');
	if (typeof characterSize !== 'number') throw new Error('characterSize must be a number.');

	if (currentValue > totalValue) currentValue = totalValue;
	if (currentValue < 0) currentValue = 0;
	if (totalValue <= 0) totalValue = 1;

	const percentage = currentValue / totalValue;
	let numFilledCharacters = Math.round(characterSize * percentage);
	const numUnfilledCharacters = characterSize - numFilledCharacters;

	if (numFilledCharacters <= 0) numFilledCharacters = 0;
	if (numFilledCharacters > characterSize) numFilledCharacters = characterSize;

	const progressText = '▇'.repeat(numFilledCharacters);
	const emptyProgressText = '—'.repeat(numUnfilledCharacters);
	const percentageText = Math.round(percentage * 100) + '%';
	return '[' + progressText + emptyProgressText + ']' + percentageText;
};

export const toNumericOrdinal = (number: number): string => {
	if (typeof number !== 'number' || isNaN(number)) throw new Error('Input is not a valid number');

	const absoluteNumber = Math.abs(number);
	if (absoluteNumber % 100 >= 11 && absoluteNumber % 100 <= 13) return number + 'th';

	switch (absoluteNumber % 10) {
		case 1: return number + 'st';
		case 2: return number + 'nd';
		case 3: return number + 'rd';
		default: return number + 'th';
	}
};

export const toWordOrdinal = (number: number): string => {
	if (typeof number !== 'number' || isNaN(number)) throw new Error('Input is not a valid number');
	if (number < 0) throw new Error('Number should be non-negative');

	const ordinalsUpTo19 = [
		'zeroth','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth',
		'tenth','eleventh','twelfth','thirteenth','fourteenth','fifteenth','sixteenth','seventeenth','eighteenth','nineteenth'
	];
	const ordinalsForTens = ['','tenth','twentieth','thirtieth','fortieth','fiftieth','sixtieth','seventieth','eightieth','ninetieth'];
	const wordsForTens = ['','ten','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety','hundred'];

	if (number < ordinalsUpTo19.length) return ordinalsUpTo19[number];

	const lastDigit = number % 10;
	const numTens = Math.floor(number / 10);

	if (lastDigit === 0) {
		if (numTens < ordinalsForTens.length) return ordinalsForTens[numTens];
		throw new Error('Number too large');
	}

	if (numTens < wordsForTens.length) return wordsForTens[numTens] + '-' + ordinalsUpTo19[lastDigit];
	throw new Error('Number too large');
};

export const toListOfWords = (words: string[], conjunction: string = 'and'): string => {
	if (!words || words.length <= 0) return "";
	if (words.length === 1) return `${words[0]}`;
	if (words.length === 2) return `${words[0]} ${conjunction} ${words[1]}`;
	const lastWord = words[words.length - 1];
	return `${words.slice(0, -1).join(", ")}, ${conjunction} ${lastWord}`;
};

export const wrapTextByLineWidth = (text: string, lineWidth: number): string[] => {
	if (typeof text !== 'string') throw new Error('text must be a string.');
	if (typeof lineWidth !== 'number' || lineWidth <= 0) throw new Error('lineWidth must be a positive number.');

	const lines: string[] = [];
	let currentText = text.replace(/[^\S\r\n]+/g, ' ').trim();
	if (currentText.length === 0) return [];

	while (currentText.length > lineWidth) {
		let newLine = currentText.substring(0, lineWidth);
		let lineEndIndex = newLine.length;
		let lineEndCharacter = currentText.charAt(lineEndIndex);

		while (lineEndIndex >= 0 && !/\s/.test(lineEndCharacter)) {
			lineEndIndex--;
			lineEndCharacter = currentText.charAt(lineEndIndex);
		}

		let nextLineStartIndex = lineEndIndex + 1;
		if (lineEndIndex < 0) {
			lineEndIndex = newLine.length;
			nextLineStartIndex = lineEndIndex;
		}

		newLine = newLine.substring(0, lineEndIndex).trim();
		currentText = currentText.substring(nextLineStartIndex);
		lines.push(newLine);
	}

	lines.push(currentText);
	return lines;
};

export const removeLinks = (string: string): string =>
	string.replace(/(https?:\/\/[^\s]+)/g, '');

export const removeEmojis = (string: string): string =>
	string.replace(/(©|®|[ -㌀]|\ud83c[퀀-\udfff]|\ud83d[퀀-\udfff]|\ud83e[퀀-\udfff])/g, '');

export const findStringStartingWith = (startingString: string, possibleStrings: string[]): string | undefined => {
	if (typeof startingString !== 'string') throw new Error('startingString must be a string.');
	if (!Array.isArray(possibleStrings)) throw new Error('possibleStrings must be an array.');
	if (possibleStrings.some(s => typeof s !== 'string')) throw new Error('possibleStrings must be an array of strings.');
	if (possibleStrings.length === 0) return undefined;
	return possibleStrings.find(s => s.toLowerCase().startsWith(startingString.toLowerCase()));
};

export function findStringsContaining(containingString: string, possibleStrings: string[]): string[] {
	if (containingString.trim() === '') return possibleStrings;
	return possibleStrings
		.filter(s => s.toLowerCase().includes(containingString.toLowerCase()))
		.sort((s1, s2) => {
			const is1Start = s1.toLowerCase().startsWith(containingString.toLowerCase());
			const is2Start = s2.toLowerCase().startsWith(containingString.toLowerCase());
			if (is1Start && !is2Start) return -1;
			if (!is1Start && is2Start) return 1;
			return s1.localeCompare(s2);
		});
}

export const incrementEndNumber = (string: string, incrementAmount: number = 1): string => {
	if (typeof string !== 'string') throw new Error('string must be a string.');
	if (typeof incrementAmount !== 'number') throw new Error('incrementAmount must be a number.');

	const endNumberMatch = string.match(/\d+$/);
	if (!endNumberMatch) return string + (1 + incrementAmount);

	const endNumber = Number(endNumberMatch[0]);
	const numDigits = endNumber.toString().length;
	return `${string.slice(0, -numDigits)}${endNumber + incrementAmount}`;
};

export const removeCharacterAt = (string: string, index: number): string => {
	if (!Number.isInteger(index)) throw new InvalidArgumentError(`index must be an integer, but got ${index}.`);
	if (index < 0 || index >= string.length)
		throw new InvalidArgumentError(`index must be between 0 and ${string.length - 1}, but got ${index}.`);
	return string.slice(0, index) + string.slice(index + 1);
};

export const removeCharactersAsGivenFromEnd = (string: string, charactersToRemove: string | string[]): string => {
	const characters = typeof charactersToRemove !== 'string' ? charactersToRemove.join('') : charactersToRemove;
	const characterToCounts = getCharacterCounts(characters);

	for (let index = string.length - 1; index >= 0; index--) {
		const character = string.charAt(index);
		if (characterToCounts.has(character)) {
			string = removeCharacterAt(string, index);
			characterToCounts.set(character, characterToCounts.get(character)! - 1);
			if (characterToCounts.get(character) === 0) characterToCounts.delete(character);
		}
	}

	if (characterToCounts.size > 0)
		throw new InvalidArgumentError(
			`charactersToRemove argument, ${charactersToRemove}, contains characters not in the given string.`
		);

	return string;
};

export const removeMissingCharacters = (string: string, availableCharacters: string): string => {
	const { missingCharacters } = getCharacterDifferences(string, availableCharacters);
	return removeCharactersAsGivenFromEnd(string, missingCharacters);
};

export const escapeDiscordMarkdown = (text: string): string => {
	const MARKDOWN_CHARS = /[_*~`<|()[\]{}#+\\]|(-#)/g;
	const result: string[] = [];
	let index = 0;

	while (index < text.length) {
		if (text.startsWith("```", index)) {
			const closeIndex = text.indexOf("```", index + 3);
			if (closeIndex !== -1) { result.push(text.slice(index, closeIndex + 3)); index = closeIndex + 3; continue; }
		}
		if (text.startsWith("``", index) && !text.startsWith("```", index)) {
			const closeIndex = text.indexOf("``", index + 2);
			if (closeIndex !== -1) { result.push(text.slice(index, closeIndex + 2)); index = closeIndex + 2; continue; }
		}
		if (text[index] === "`") {
			const closeIndex = text.indexOf("`", index + 1);
			if (closeIndex !== -1) { result.push(text.slice(index, closeIndex + 1)); index = closeIndex + 1; continue; }
		}
		const char = text[index];
		result.push(MARKDOWN_CHARS.test(char) ? `\\${char}` : char);
		MARKDOWN_CHARS.lastIndex = 0;
		index++;
	}

	return result.join("");
};

export function chooseByPlurality<ReturnType>(value: number, singular: ReturnType, plural: ReturnType): ReturnType {
	return value === 1 ? singular : plural;
}

export function addSIfPlural(text: string, amount: number) {
	return chooseByPlurality(amount, `${text}`, `${text}s`);
}

export function toAmountOfNoun(amount: number, text: string) {
	return `${toReadableNumber(amount)} ${addSIfPlural(text, amount)}`;
}

export function capitalize(text: string) {
	if (text.length === 0) return text;
	if (text.length === 1) return text.toUpperCase();
	return text.charAt(0).toUpperCase() + text.slice(1);
}

export function joinLines(...lines: Array<string | string[] | undefined | null>) {
	const flattenedLines = lines.flat();
	return flattenedLines.filter(line => line !== undefined && line !== null).join('\n');
}

export function capitalizeFirstLetter(string: string) {
	return string.charAt(0).toUpperCase() + string.slice(1);
}

export function truncateText(text: string, maxLength: number, overflowSuffix: string = '...'): string {
	if (text.length <= maxLength) return text;
	return `${text.slice(0, maxLength - overflowSuffix.length)}${overflowSuffix}`;
}

export function sortCharacters(string: string): string {
	return [...string].sort().join('');
}

export function toReadableNumber(number: number | string): string {
	const numString = typeof number === 'number' ? number.toString() : number;
	const floatNumber = parseFloat(numString);

	if (isNaN(floatNumber))
		throw new InvalidArgumentError(`Expected a number to be passed to toReadableNumber(), but got ${numString}.`);

	const [integerPart, decimalPart] = numString.replace(/^0+/, '').split('.');
	const formattedInteger = parseInt(integerPart || '0').toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

	if (decimalPart !== undefined) {
		const formattedDecimal = decimalPart.replace(/0+$/, '');
		return `${formattedInteger}.${formattedDecimal}`;
	}

	return formattedInteger;
}

export function toConciseReadableDate(date: Date): string {
	if (!date || !(date instanceof Date) || isNaN(date.getTime()))
		throw new Error(`Expected a valid Date for toConciseReadableDate, but got ${date}.`);

	const conciseWeekdayName = date.toLocaleString('default', { weekday: 'short' });
	const monthName = date.toLocaleString('default', { month: 'short' });
	const dateNum = date.getDate();
	const fullYear = date.getFullYear();
	const displayTime = date.toLocaleString('default', { hour: 'numeric', minute: 'numeric', hour12: true });
	return `${conciseWeekdayName}, ${monthName} ${dateNum} ${fullYear} at ${displayTime}`;
}

function toConciseReadableTime(date: Date): string {
	const hourNum24 = date.getHours();
	const minuteNum = date.getMinutes();
	const meridiem = hourNum24 < 12 ? 'AM' : 'PM';
	let hourNum = hourNum24 % 12;
	if (hourNum === 0) hourNum = 12;
	if (minuteNum === 0) return `${hourNum}${meridiem}`;
	return `${hourNum}:${String(minuteNum).padStart(2, '0')} ${meridiem}`;
}

function toCompactReadableTime(date: Date): string {
	const hourNum24 = date.getHours();
	const minuteNum = date.getMinutes();
	const meridiem = hourNum24 < 12 ? 'AM' : 'PM';
	if (meridiem === 'AM') return `${hourNum24}:${String(minuteNum).padStart(2, '0')}`;
	let hourNum = hourNum24 % 12;
	if (hourNum === 0) hourNum = 12;
	if (minuteNum === 0) return `${hourNum}PM`;
	return `${hourNum}:${String(minuteNum).padStart(2, '0')}PM`;
}

export function toConciseReadableDates(dates: Date[]): string {
	if (dates.length === 0) throw new Error(`Expected at least one Date object for toConciseReadableDates.`);

	const ascendingDates = dates
		.filter(date => date instanceof Date && !isNaN(date.getTime()))
		.slice()
		.sort((d1, d2) => d1.getTime() - d2.getTime());

	if (ascendingDates.length === 0) throw new Error(`Expected at least one valid Date object.`);

	const getDayStringOf = (date: Date) => {
		const yearNum = date.getFullYear();
		const monthNum = String(date.getMonth() + 1).padStart(2, '0');
		const dayNum = String(date.getDate()).padStart(2, '0');
		return `${yearNum}-${monthNum}-${dayNum}`;
	};

	const dayStringToTimes = new Map<string, Date[]>();
	for (const date of ascendingDates) {
		const key = getDayStringOf(date);
		const datesForTheDay = dayStringToTimes.get(key) ?? [];
		datesForTheDay.push(date);
		dayStringToTimes.set(key, datesForTheDay);
	}

	const distinctDays = Array.from(dayStringToTimes.entries());

	if (distinctDays.length <= 8) {
		const lines: string[] = [];
		for (const [, datesForTheDay] of dayStringToTimes) {
			const firstDate = datesForTheDay[0];
			const conciseWeekdayName = firstDate.toLocaleString('default', { weekday: 'short' });
			const monthName = firstDate.toLocaleString('default', { month: 'long' });
			const dateNum = firstDate.getDate();
			const fullYear = firstDate.getFullYear();
			const ascendingTimes = datesForTheDay.sort((d1, d2) => d1.getTime() - d2.getTime());
			const timeStrings: string[] = [];
			let previousTime = '';
			for (const time of ascendingTimes) {
				const timeString = toConciseReadableTime(time);
				if (timeString !== previousTime) { timeStrings.push(timeString); previousTime = timeString; }
			}
			lines.push(`${conciseWeekdayName}, ${monthName} ${dateNum} ${fullYear} at ${timeStrings.join(', ')}`);
		}
		return lines.join('\n');
	}

	const lines: string[] = [];
	const earliestDate = ascendingDates[0];
	let currentMonday = getMondayOfThisWeek(earliestDate);
	const initialMonthName = currentMonday.toLocaleString('default', { month: 'long' });
	let linePrefix = `${initialMonthName} ${currentMonday.getDate()}-${getSundayOfThisWeek(currentMonday).getDate()} ${currentMonday.getFullYear()} — `;
	let compactDayStrings: string[] = [];

	for (const [, datesForTheDay] of distinctDays) {
		const baseDate = datesForTheDay[0];
		const mondayOfDay = getMondayOfThisWeek(baseDate);

		if (mondayOfDay.getTime() !== currentMonday.getTime()) {
			lines.push(`${linePrefix}${compactDayStrings.join(' • ')}`);
			compactDayStrings = [];
			currentMonday = mondayOfDay;
			const monthName = currentMonday.toLocaleString('default', { month: 'long' });
			linePrefix = `${monthName} ${currentMonday.getDate()}-${getSundayOfThisWeek(currentMonday).getDate()} ${currentMonday.getFullYear()} — `;
		}

		const weekdayName = baseDate.toLocaleString('default', { weekday: 'short' });
		const timeString = datesForTheDay.map(toCompactReadableTime).join(', ');
		compactDayStrings.push(`${weekdayName} ${baseDate.getDate()} (${timeString})`);
	}

	lines.push(`${linePrefix}${compactDayStrings.join(' • ')}`);
	return lines.join('\n');
}
