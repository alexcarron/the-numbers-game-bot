import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from "discord.js";
import { GameSession } from "../session-store";
import { ButtonIds } from "./button-ids";
import { Question, getAvailableCountFromMap, getDisplayNumber } from "../question-pool";
import { GameMessageContent } from "./message-types";

export function buildQuestionMessage(session: GameSession, question: Question): GameMessageContent {
	const { guildId } = session;
	const remainingCount = getAvailableCountFromMap(session.questionIndexMap, session.usedQuestionIds);
	const totalCount = session.questionIndexMap.size;
	const displayNumber = getDisplayNumber(session.questionIndexMap, question.id);

	const embed = new EmbedBuilder()
		.setTitle(displayNumber !== undefined ? `Question #${displayNumber}` : "Question")
		.setDescription(question.text)
		.setColor(0x58DDF2)
		.setFooter({ text: `${remainingCount}/${totalCount} left` });

	const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
		new ButtonBuilder()
			.setCustomId(ButtonIds.nextPlayer(guildId))
			.setLabel("Next Player")
			.setStyle(ButtonStyle.Primary),
		new ButtonBuilder()
			.setCustomId(ButtonIds.endGame(guildId))
			.setLabel("End Game")
			.setStyle(ButtonStyle.Danger),
	);

	return { content: "", embeds: [embed], components: [row] };
}
