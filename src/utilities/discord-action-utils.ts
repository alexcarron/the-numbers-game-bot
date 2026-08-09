import {
	ActionRowBuilder,
	ButtonBuilder,
	ButtonStyle,
	CategoryChannel,
	CategoryChannelResolvable,
	ChatInputCommandInteraction,
	CommandInteraction,
	GuildChannel,
	GuildChannelCreateOptions,
	GuildMember,
	InteractionResponse,
	Message,
	MessageComponentInteraction,
	MessageCreateOptions,
	MessageEditOptions,
	MessageFlags,
	ModalBuilder,
	ModalSubmitInteraction,
	OverwriteData,
	OverwriteResolvable,
	OverwriteType,
	PermissionFlagsBits,
	PermissionOverwriteOptions,
	TextChannel,
	TextInputBuilder,
	TextInputStyle,
	User,
	ButtonInteraction,
	InteractionReplyOptions,
} from 'discord.js';

import {
	fetchAllMessagesInChannel,
	fetchChannel,
	fetchChannelsInCategory,
	getEveryoneRole,
	fetchCategory,
	fetchUser,
} from './discord-fetch-utils';
import { incrementEndNumber, joinLines } from './string-manipulation-utils';
import { logError, logInfo, logWarning } from './logging-utils';
import { getShuffledArray } from './data-structure-utils';
import { InvalidArgumentTypeError } from './error-utils';
import { isArrayOfOneObject, isBoolean, isUndefined } from './types/type-guards';

const MAX_DM_MESSAGE_LENGTH = 4000;
const MAX_CHANNEL_MESSAGE_LENGTH = 2000;

export function toInteractionReplyFromMessageCreateOptions(
	messageCreateOptions: MessageCreateOptions
): InteractionReplyOptions {
	return {
		...messageCreateOptions,
		flags: MessageFlags.Ephemeral,
	} as InteractionReplyOptions;
}

export function toMessageEditFromCreateOptions(
	messageCreateOptions: MessageCreateOptions
): MessageEditOptions {
	return messageCreateOptions as MessageEditOptions;
}

export async function confirmInteractionWithButtons({
	interaction,
	message,
	confirmText,
	cancelText,
	confirmUpdateText,
	cancelUpdateText,
}: {
	interaction: ChatInputCommandInteraction;
	message: string;
	confirmText: string;
	cancelText: string;
	confirmUpdateText: string;
	cancelUpdateText: string;
}): Promise<boolean> {
	const confirmButton = new ButtonBuilder()
		.setCustomId('confirm')
		.setLabel(confirmText)
		.setStyle(ButtonStyle.Success);

	const cancelButton = new ButtonBuilder()
		.setCustomId('cancel')
		.setLabel(cancelText)
		.setStyle(ButtonStyle.Secondary);

	// @ts-ignore
	const actionRow = new ActionRowBuilder().addComponents(cancelButton, confirmButton);

	const confirmationMessage = await interaction.editReply({
		content: message,
		// @ts-ignore
		components: [actionRow],
	});

	const filter = (otherInteraction: MessageComponentInteraction): boolean =>
		otherInteraction.user.id === interaction.user.id;

	try {
		const confirmation = await confirmationMessage.awaitMessageComponent({ filter, time: 120_000 });
		if (confirmation.customId === 'confirm') {
			await confirmation.update({ content: `${confirmUpdateText}`, components: [] });
			return true;
		} else {
			await confirmation.update({ content: `${cancelUpdateText}`, components: [] });
			return false;
		}
	} catch {
		await interaction.editReply({ content: 'Response not received in time', components: [] });
	}
	return false;
}

export async function addRoleToMember(guildMember: GuildMember, role: import('discord.js').RoleResolvable): Promise<void> {
	await guildMember.roles.add(role);
}

export async function removeRoleFromMember(guildMember: GuildMember, role: import('discord.js').RoleResolvable): Promise<void> {
	if (!guildMember.roles.cache.some((memberRole) => memberRole.id === role)) return;
	await guildMember.roles.remove(role);
}

export async function removeAllRolesFromMember(guildMember: GuildMember): Promise<void> {
	for (const roleId of guildMember.roles.cache.keys()) {
		if (roleId === guildMember.guild.id) continue;
		await removeRoleFromMember(guildMember, roleId);
	}
}

export async function deferInteraction(
	interaction: ChatInputCommandInteraction | CommandInteraction | MessageComponentInteraction | ModalSubmitInteraction | ButtonInteraction,
	messageContent = "Running command..."
): Promise<void> {
	if (!interaction || typeof interaction.reply !== 'function') return;

	const replyContent = { content: messageContent };

	try {
		if (interaction.replied) {
			await interaction.followUp(replyContent);
		} else if (interaction.deferred) {
			await interaction.editReply(replyContent);
		} else {
			try {
				await interaction.deferReply({ flags: MessageFlags.Ephemeral });
			} catch {
				try {
					await interaction.deferReply();
				} catch {
					try {
						await interaction.reply({ ...replyContent, flags: MessageFlags.Ephemeral });
					} catch {
						try {
							await interaction.reply(replyContent);
						} catch {
							logWarning("Interaction already expired: unable to reply/follow-up");
						}
					}
				}
			}
		}
	} catch (error) {
		if (error instanceof Error === false) throw error;
		if ('code' in (error as Error) && (error as any).code === 10062) {
			logWarning("Interaction already expired: unable to reply/follow-up");
		} else {
			logError("Error responding to interaction:", error as Error);
		}
	}
}

export async function replyToInteraction(
	interaction: CommandInteraction | MessageComponentInteraction | ModalSubmitInteraction | ButtonInteraction,
	...lines: any[]
): Promise<InteractionResponse | Message<boolean> | Message> {
	let interactionReplyOptions: InteractionReplyOptions;
	if (isArrayOfOneObject(lines)) {
		interactionReplyOptions = toInteractionReplyFromMessageCreateOptions(lines[0]);
	} else {
		interactionReplyOptions = { content: joinLines(...lines) };
	}

	try {
		if (interaction && "reply" in interaction && typeof interaction.reply === "function") {
			return await interaction.reply({ ...interactionReplyOptions, flags: MessageFlags.Ephemeral });
		}
		throw new InvalidArgumentTypeError({
			functionName: "replyToInteraction",
			argumentName: "interaction",
			expectedType: "ReplyableInteraction",
			actualValue: interaction
		});
	} catch {
		return editReplyToInteraction(interaction, interactionReplyOptions);
	}
}

export async function editReplyToInteraction(
	interaction: CommandInteraction | MessageComponentInteraction | ModalSubmitInteraction | ButtonInteraction,
	...lines: any[]
): Promise<Message<boolean>> {
	let newMessageContents: any;
	if (isArrayOfOneObject(lines)) {
		newMessageContents = lines[0];
	} else {
		newMessageContents = joinLines(...lines);
	}

	if (interaction && (interaction.replied || interaction.deferred)) {
		if (typeof newMessageContents === "string")
			newMessageContents = { content: newMessageContents, components: [] };
		return await interaction.editReply(newMessageContents);
	}

	throw new Error('Interaction is not deferred or replied');
}

export async function addReplyToInteraction(
	interaction: CommandInteraction | MessageComponentInteraction | ModalSubmitInteraction | ButtonInteraction,
	...lines: any[]
) {
	let interactionReplyOptions: InteractionReplyOptions;
	if (isArrayOfOneObject(lines)) {
		interactionReplyOptions = toInteractionReplyFromMessageCreateOptions(lines[0]);
	} else {
		interactionReplyOptions = { content: joinLines(...lines) };
	}

	try {
		if (
			interaction &&
			"reply" in interaction &&
			typeof interaction.reply === "function" &&
			!interaction.replied &&
			!interaction.deferred
		) {
			return await interaction.reply({ ...interactionReplyOptions, flags: MessageFlags.Ephemeral });
		}
		throw new InvalidArgumentTypeError({
			functionName: "addReplyToInteraction",
			argumentName: "interaction",
			expectedType: "ReplyableInteraction",
			actualValue: interaction
		});
	} catch {
		return interaction.followUp({ ...interactionReplyOptions, flags: MessageFlags.Ephemeral });
	}
}

export async function getInputFromCreatedTextModal({
	interaction,
	modalTitle = "",
	placeholder = "",
}: {
	interaction: ChatInputCommandInteraction | ButtonInteraction;
	modalTitle?: string;
	placeholder?: string;
}): Promise<string | undefined> {
	if (!interaction) throw new Error("Interaction is required");

	const modalID = `${modalTitle.replace(" ", "")}Modal`;
	const textInputID = `${modalTitle.replace(" ", "")}TextInput`;

	const modal = new ModalBuilder().setCustomId(modalID).setTitle(modalTitle);

	const textInput = new TextInputBuilder()
		.setCustomId(textInputID)
		.setLabel(modalTitle)
		.setMaxLength(1_900)
		.setPlaceholder(placeholder)
		.setValue(placeholder)
		.setRequired(false)
		.setStyle(TextInputStyle.Paragraph);

	// @ts-ignore
	const textInputActionRow = new ActionRowBuilder().addComponents(textInput);
	// @ts-ignore
	modal.addComponents(textInputActionRow);

	try {
		await interaction.showModal(modal);

		const submittedInteraction = await interaction.awaitModalSubmit({
			filter: (i) => i.customId === modalID && i.user.id === interaction.user.id,
			time: 300_000,
		});

		return submittedInteraction.fields.getTextInputValue(textInputID);
	} catch {
		return undefined;
	}
}

export async function sendMessageInChannel(
	channel: TextChannel,
	...lines: any[]
): Promise<Message> {
	const content = joinLines(...lines);
	const messages: Message[] = [];

	const MAX_LENGTH = MAX_CHANNEL_MESSAGE_LENGTH;
	const chunks = chunkMessage(content, MAX_LENGTH);

	for (const chunk of chunks) {
		const message = await channel.send(chunk);
		messages.push(message);
	}

	return messages[messages.length - 1];
}

function chunkMessage(content: string, maxLength: number): string[] {
	if (content.length <= maxLength) return [content];

	const chunks: string[] = [];
	let remaining = content;

	while (remaining.length > 0) {
		if (remaining.length <= maxLength) {
			chunks.push(remaining);
			break;
		}

		let breakAt = remaining.lastIndexOf('\n', maxLength);
		if (breakAt <= 0) breakAt = maxLength;

		chunks.push(remaining.slice(0, breakAt));
		remaining = remaining.slice(breakAt).trimStart();
	}

	return chunks;
}

export async function dmUser(user: User, ...lines: any[]): Promise<void> {
	const content = joinLines(...lines);
	const dmChannel = await user.createDM();

	const chunks = chunkMessage(content, MAX_DM_MESSAGE_LENGTH);
	for (const chunk of chunks) {
		await dmChannel.send(chunk);
	}
}

export async function deleteAllMessagesInChannel(channel: TextChannel): Promise<void> {
	const messages = await fetchAllMessagesInChannel(channel);
	for (const message of messages) {
		await message.delete().catch(() => {});
	}
}

export async function setChannelMessage(
	channel: TextChannel,
	messageContents: MessageCreateOptions
): Promise<Message> {
	const messages = await fetchAllMessagesInChannel(channel);
	const botId = global.client.user?.id;

	if (messages.length === 1 && botId && messages[0].author.id === botId) {
		return await messages[0].edit(toMessageEditFromCreateOptions(messageContents));
	}

	await deleteAllMessagesInChannel(channel);
	return await channel.send(messageContents);
}

export async function addButtonToMessageContents(
	messageContents: MessageCreateOptions,
	button: ButtonBuilder
): Promise<MessageCreateOptions> {
	const components = [...(messageContents.components ?? [])];
	// @ts-ignore
	const actionRow = new ActionRowBuilder().addComponents(button);
	// @ts-ignore
	components.push(actionRow);
	return { ...messageContents, components };
}

export function createPermission(
	targetId: string,
	targetType: OverwriteType,
	allow: bigint[] = [],
	deny: bigint[] = []
): OverwriteData {
	return { id: targetId, type: targetType, allow, deny };
}

export async function addPermissionToChannel(
	channel: GuildChannel,
	permission: OverwriteResolvable
): Promise<void> {
	await channel.permissionOverwrites.create(permission.id as string, permission as PermissionOverwriteOptions);
}

export async function changePermissionOnChannel(
	channel: GuildChannel,
	permission: OverwriteResolvable
): Promise<void> {
	await channel.permissionOverwrites.edit(permission.id as string, permission as PermissionOverwriteOptions);
}

export async function removePermissionFromChannel(
	channel: GuildChannel,
	targetId: string
): Promise<void> {
	await channel.permissionOverwrites.delete(targetId);
}

export async function removeAllPermissionsFromChannel(channel: GuildChannel): Promise<void> {
	await channel.permissionOverwrites.set([]);
}

export async function openChannel(channel: GuildChannel, roleId?: string): Promise<void> {
	const guild = channel.guild;
	const targetId = roleId ?? guild.id;
	await channel.permissionOverwrites.edit(targetId, { ViewChannel: true, SendMessages: true });
}

export async function closeChannel(channel: GuildChannel, roleId?: string): Promise<void> {
	const guild = channel.guild;
	const targetId = roleId ?? guild.id;
	await channel.permissionOverwrites.edit(targetId, { ViewChannel: false, SendMessages: false });
}

export async function createChannel(
	options: GuildChannelCreateOptions & { guild: import('discord.js').Guild }
): Promise<TextChannel> {
	const { guild, ...channelOptions } = options;
	return await guild.channels.create({
		type: 0,
		...channelOptions
	}) as TextChannel;
}

export async function createCategory(
	guild: import('discord.js').Guild,
	name: string
): Promise<CategoryChannel> {
	return await guild.channels.create({
		name,
		type: 4,
	}) as unknown as CategoryChannel;
}

export async function waitForButtonPressThen(
	message: Message,
	userId: string,
	onButtonPress: (buttonInteraction: ButtonInteraction) => Promise<void>,
	timeoutMs: number = 120_000
): Promise<void> {
	const filter = (i: MessageComponentInteraction) => i.user.id === userId;
	try {
		const buttonInteraction = await message.awaitMessageComponent({
			filter,
			time: timeoutMs,
		}) as ButtonInteraction;
		await onButtonPress(buttonInteraction);
	} catch {
		// timed out or no interaction
	}
}
