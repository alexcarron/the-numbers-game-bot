import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import { GameSession } from "../session-store";
import { ButtonIds } from "./button-ids";
import { GameMessageContent } from "./message-types";

export function buildExhaustedMessage(session: GameSession): GameMessageContent {
	const { guildId } = session;

	const embed = new EmbedBuilder()
		.setTitle("All Questions Used!")
		.setDescription(
			`Every question has been answered!\n\n**${session.usedQuestionIds.size} questions** in total`
		)
		.setColor(0x57F287);

	const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
		new ButtonBuilder()
			.setCustomId(ButtonIds.endGame(guildId))
			.setLabel("End Game")
			.setStyle(ButtonStyle.Danger),
	);

	return { content: "", embeds: [embed], components: [row] };
}