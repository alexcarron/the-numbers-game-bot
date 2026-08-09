import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from "discord.js";
import { GameSession } from "../session-store";
import { ButtonIds } from "./button-ids";
import { getAvailableCountFromMap } from "../question-pool";
import { GameMessageContent } from "./message-types";

export function buildTurnMessage(session: GameSession, errorMessage?: string): GameMessageContent {
	const { guildId } = session;
	const currentPlayer = session.players[session.currentPlayerIndex];
	const remainingCount = getAvailableCountFromMap(session.questionIndexMap, session.usedQuestionIds);
	const totalCount = session.questionIndexMap.size;
	const isQuestionShown = session.gamePhase === "question-shown";

	const descriptionLines = [
		`Pick a question or enter a number 1–${totalCount}`,
	];
	if (errorMessage) {
		descriptionLines.push("", `> ${errorMessage}`);
	}

	const embed = new EmbedBuilder()
		.setTitle(`${currentPlayer.displayName}'s turn`)
		.setDescription(descriptionLines.join("\n"))
		.setColor(0xB5F5FF)
		.setFooter({ text: `${remainingCount}/${totalCount} left` });

	const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
		new ButtonBuilder()
			.setCustomId(ButtonIds.rollQuestion(guildId))
			.setLabel("Get Random Question")
			.setStyle(ButtonStyle.Primary)
			.setDisabled(isQuestionShown),
		new ButtonBuilder()
			.setCustomId(ButtonIds.pickNumber(guildId))
			.setLabel("Pick a Number")
			.setStyle(ButtonStyle.Secondary)
			.setDisabled(isQuestionShown),
		new ButtonBuilder()
			.setCustomId(ButtonIds.endGame(guildId))
			.setLabel("End Game")
			.setStyle(ButtonStyle.Danger),
	);

	return {
		content: `<@${currentPlayer.id}>`,
		components: [row],
		embeds: [embed],
	};
}
