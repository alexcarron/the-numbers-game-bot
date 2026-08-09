import { ActionRowBuilder, ButtonBuilder, EmbedBuilder } from "discord.js";

export type GameMessageContent = {
	content: string;
	embeds: EmbedBuilder[];
	components: ActionRowBuilder<ButtonBuilder>[];
};
