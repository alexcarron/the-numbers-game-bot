import * as fs from "fs";
import * as path from "path";

export type Question = {
	id: number;
	text: string;
	categories: string[];
};

let cachedQuestions: Question[] | null = null;

function readQuestionsFile(filePath: string): Question[] {
	const raw = fs.readFileSync(filePath, "utf-8");
	return JSON.parse(raw) as Question[];
}

function loadQuestions(): Question[] {
	if (cachedQuestions !== null) return cachedQuestions;
	const dataDir = path.join(process.cwd(), "data");
	const questions = readQuestionsFile(path.join(dataDir, "questions.json"));
	const localPath = path.join(dataDir, "questions.local.json");
	if (fs.existsSync(localPath)) {
		questions.push(...readQuestionsFile(localPath));
	}
	cachedQuestions = questions;
	return cachedQuestions;
}

export function getTotalCount(): number {
	return loadQuestions().length;
}

export function getAvailableQuestions(usedIds: Set<number>, isNSFWAllowed: boolean): Question[] {
	return loadQuestions().filter(q =>
		!usedIds.has(q.id) &&
		(isNSFWAllowed || !q.categories.includes("nsfw"))
	);
}

export function getAvailableCount(usedIds: Set<number>, isNSFWAllowed: boolean): number {
	return getAvailableQuestions(usedIds, isNSFWAllowed).length;
}

export function getQuestionById(id: number): Question | undefined {
	return loadQuestions().find(q => q.id === id);
}

export function buildQuestionIndexMap(isNSFWAllowed: boolean): Map<number, number> {
	const questions = loadQuestions().filter(
		q => isNSFWAllowed || !q.categories.includes("nsfw")
	);
	const map = new Map<number, number>();
	questions.forEach((q, i) => map.set(i + 1, q.id));
	return map;
}

export function getAvailableCountFromMap(map: Map<number, number>, usedIds: Set<number>): number {
	let count = 0;
	for (const realId of map.values()) {
		if (!usedIds.has(realId)) count++;
	}
	return count;
}

export function getDisplayNumber(map: Map<number, number>, realId: number): number | undefined {
	for (const [displayNum, id] of map) {
		if (id === realId) return displayNum;
	}
	return undefined;
}

export function getRandomQuestionFromMap(map: Map<number, number>, usedIds: Set<number>): Question | null {
	const available: Question[] = [];
	for (const realId of map.values()) {
		if (!usedIds.has(realId)) {
			const q = getQuestionById(realId);
			if (q) available.push(q);
		}
	}
	if (available.length === 0) return null;
	return available[Math.floor(Math.random() * available.length)];
}

export type QuestionPickResult =
	| { question: Question; error?: never }
	| { error: string; question?: never };

export function pickQuestionByNumber(
	input: string,
	questionIndexMap: Map<number, number>,
	usedIds: Set<number>,
): QuestionPickResult {
	const maxNum = questionIndexMap.size;
	const parsed = parseInt(input.trim(), 10);

	if (isNaN(parsed) || parsed < 1 || parsed > maxNum) {
		return { error: `Enter a number between **1** and **${maxNum}**.` };
	}

	const realId = questionIndexMap.get(parsed);
	if (realId === undefined) {
		return { error: `**${parsed}** is not a valid question number.` };
	}

	if (usedIds.has(realId)) {
		return { error: `**#${parsed}** was already asked this session. Pick a different number or try Random Question.` };
	}

	const question = getQuestionById(realId);
	if (!question) {
		return { error: `Something went wrong looking up question **${parsed}**. Try a different number.` };
	}

	return { question };
}
