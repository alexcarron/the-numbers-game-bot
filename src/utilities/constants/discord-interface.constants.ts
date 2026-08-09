import {
	APIMessageComponentEmoji,
	ButtonInteraction,
	ChatInputCommandInteraction,
	ContextMenuCommandInteraction,
	MessageContextMenuCommandInteraction,
	SelectMenuInteraction,
	UserContextMenuCommandInteraction
} from "discord.js";

export const EMPTY = '_ _';
export const EMPTY_LINE = EMPTY + '\n';

export type DiscordSelectMenuOption = {
	label: string;
	value: string;
	description?: string;
	emoji?: APIMessageComponentEmoji;
	default?: boolean;
};

export type InteractionWithModalSupport =
	| ButtonInteraction
	| SelectMenuInteraction
	| ChatInputCommandInteraction
	| ContextMenuCommandInteraction
	| MessageContextMenuCommandInteraction
	| UserContextMenuCommandInteraction;
