import { GameMessageContent } from "./message-types";

export function buildGameEndMessage(questionsAnswered: number): GameMessageContent {
	const questionsText = questionsAnswered === 1 ? "1 question" : `${questionsAnswered} questions`;
	return {
		content: `Congratulations! You've answered ${questionsText}`,
		components: [],
		embeds: [],
	};
}