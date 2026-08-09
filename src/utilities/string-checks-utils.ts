import { InvalidArgumentError } from "./error-utils";
import GraphemeSplitter from "grapheme-splitter";

export const getCharacterCounts = (string: string | string[]): Map<string, number> => {
	const characterToCount = new Map<string, number>();
	for (const character of string) {
		if (characterToCount.has(character)) {
			characterToCount.set(character, characterToCount.get(character)! + 1);
		} else {
			characterToCount.set(character, 1);
		}
	}
	return characterToCount;
};

export const areCharactersInString = (characters: string | string[], stringToCheck: string) => {
	let charactersArray: string[];
	if (typeof characters === "string") {
		charactersArray = characters.split("");
	} else {
		const allItemsAreCharacters = characters.every((character) => character.length === 1);
		if (!allItemsAreCharacters) {
			throw new InvalidArgumentError(
				`areCharactersInString: characters must be a string or an array of strings of length 1, but got ${characters}.`
			);
		}
		charactersArray = characters;
	}

	const sourceCharacterCounts = getCharacterCounts(stringToCheck);
	const wantedCharacterCounts = getCharacterCounts(charactersArray);

	for (const [character, wantedCount] of wantedCharacterCounts) {
		if (sourceCharacterCounts.has(character)) {
			if (sourceCharacterCounts.get(character)! < wantedCount) return false;
		} else {
			return false;
		}
	}
	return true;
};

export function isIntegerString(string: string): boolean {
	if (string.trim() === '') return false;
	const number = Number(string);
	return Number.isInteger(number) && string.trim() === number.toString();
}

export function isOneSymbol(string: string): boolean {
	if (string.length === 0) return false;

	const Segment = (Intl as any).Segmenter;
	if (typeof Segment === 'function') {
		try {
			const segment = new Segment(undefined, { granularity: 'grapheme' });
			const iterator = segment.segment(string)[Symbol.iterator]() as Iterator<any>;
			const first = iterator.next();
			if (first.done) return false;
			const second = iterator.next();
			return second.done === true;
		} catch {
			// fall through
		}
	}

	const splitter = new GraphemeSplitter();
	if (typeof splitter.countGraphemes === 'function') {
		return splitter.countGraphemes(string) === 1;
	}
	return splitter.splitGraphemes(string).length === 1;
}

export function hasEmoji(string: string): boolean {
	const emojiRegex = /\p{Emoji_Presentation}|\p{Emoji}️/gu;
	return emojiRegex.test(string);
}

export function hasSymbol(string: string): boolean {
	const emojiSequenceRegex = /(?:\p{Extended_Pictographic}(?:\p{Emoji_Modifier})?(?:️)?(?:‍\p{Extended_Pictographic}(?:\p{Emoji_Modifier})?(?:️)?)*|\p{Regional_Indicator}{2})/gu;
	const withoutEmoji = string.replace(emojiSequenceRegex, '');
	const withoutJoiners = withoutEmoji.replace(/(?:‍|️|\p{Emoji_Modifier}\p{Regional_Indicator}{2})/gu, '');
	const symbolRegex = /[^\p{L}\p{N}\s]/gu;
	return symbolRegex.test(withoutJoiners);
}

export function hasNumber(string: string): boolean {
	return /\p{N}/u.test(string);
}

export function hasLetter(string: string): boolean {
	return /[a-zA-Z]/u.test(string);
}

export function hasSpace(string: string): boolean {
	return /\s/u.test(string);
}

export function isUnicodeCodePoint(codePoint: number): boolean {
	if (codePoint <= 0) return false;
	if (codePoint > 0x10FFFF) return false;
	if (codePoint >= 0xD800 && codePoint <= 0xDFFF) return false;
	if (codePoint >= 0xFDD0 && codePoint <= 0xFDEF) return false;
	if ((codePoint & 0xFFFF) === 0xFFFE || (codePoint & 0xFFFF) === 0xFFFF) return false;
	return true;
}

export function isReasonableCodePoint(codePoint: number): boolean {
	if (!isUnicodeCodePoint(codePoint)) return false;
	if (codePoint === 0x20) return true;
	if (codePoint >= 0x21 && codePoint <= 0x7E) return true;

	const ch = String.fromCodePoint(codePoint);
	if (/\p{L}/u.test(ch)) return true;
	if (/\p{N}/u.test(ch)) return true;
	if (/\p{P}/u.test(ch)) return true;
	if (/\p{S}/u.test(ch)) return true;
	if (/\p{Extended_Pictographic}/u.test(ch)) return true;
	return false;
}

export function isMultiLine(string: string): boolean {
	return string.includes('\n');
}

export function getCharacters(string: string): string[] {
	const splitter = new GraphemeSplitter();
	return splitter.splitGraphemes(string);
}

export function getNumCharacters(string: string): number {
	return getCharacters(string).length;
}

export function getNumDistinctCharacters(string: string): number {
	return new Set(getCharacters(string)).size;
}
