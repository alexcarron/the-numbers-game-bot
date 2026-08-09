import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from "discord.js";
import { GameSession } from "../session-store";
import { ButtonIds } from "./button-ids";
import { getAvailableCount } from "../question-pool";
import { GameMessageContent } from "./message-types";

export function buildLobbyMessage(session: GameSession): GameMessageContent {
	const { guildId } = session;
	const availableCount = getAvailableCount(session.usedQuestionIds, session.isNSFWAllowed);

	const playerValue = session.players.length === 0
		? "None (Click \"Join\" to play)"
		: session.players.map(p => `<@${p.id}>`).join("\n");

	const embed = new EmbedBuilder()
		.setTitle("Lobby")
		.setColor(0x9BB3C2)
		.addFields(
			{ name: `Players (${session.players.length})`, value: playerValue, inline: true },
			{ name: "Questions", value: `${availableCount}`, inline: true },
		);

	const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
		new ButtonBuilder()
			.setCustomId(ButtonIds.join(guildId))
			.setLabel("Join")
			.setStyle(ButtonStyle.Success),
		new ButtonBuilder()
			.setCustomId(ButtonIds.optOut(guildId))
			.setLabel("Leave")
			.setStyle(ButtonStyle.Danger),
		new ButtonBuilder()
			.setCustomId(ButtonIds.toggleNSFW(guildId))
			.setLabel(session.isNSFWAllowed ? "NSFW: On" : "NSFW: Off")
			.setStyle(session.isNSFWAllowed ? ButtonStyle.Primary : ButtonStyle.Secondary),
	);

	const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
		new ButtonBuilder()
			.setCustomId(ButtonIds.startGame(guildId))
			.setLabel("Start Game")
			.setStyle(ButtonStyle.Primary)
			.setDisabled(session.players.length === 0),
		new ButtonBuilder()
			.setCustomId(ButtonIds.addPlayer(guildId))
			.setLabel("Add Player")
			.setStyle(ButtonStyle.Secondary),
		new ButtonBuilder()
			.setCustomId(ButtonIds.removePlayer(guildId))
			.setLabel("Remove Player")
			.setStyle(ButtonStyle.Secondary),
	);

	return { content: "", components: [row1, row2], embeds: [embed] };
}
