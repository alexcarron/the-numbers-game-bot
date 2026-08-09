import {
	ActionRowBuilder,
	ButtonInteraction,
	ChatInputCommandInteraction,
	ChannelType,
	GuildMember,
	ModalBuilder,
	StringSelectMenuBuilder,
	StringSelectMenuInteraction,
	TextChannel,
	TextInputBuilder,
	TextInputStyle,
	UserSelectMenuBuilder,
	UserSelectMenuInteraction,
} from "discord.js";

import {
	GameSession,
	createNewSession,
	deleteSession,
	removePlayerFromSession,
	setSession,
} from "./session-store";
import { buildQuestionIndexMap, getRandomQuestionFromMap, pickQuestionByNumber } from "./question-pool";
import { buildLobbyMessage } from "./ui/lobby-message";
import { buildTurnMessage } from "./ui/turn-message";
import { buildQuestionMessage } from "./ui/question-message";
import { ButtonIds } from "./ui/button-ids";
import { buildGameEndMessage } from "./ui/game-end-message";
import { buildExhaustedMessage } from "./ui/questions-exhausted-message";

async function getGameChannel(session: GameSession): Promise<TextChannel | null> {
	const channel = global.client.channels.cache.get(session.channelId);
	if (!channel || !channel.isTextBased()) return null;
	return channel as TextChannel;
}

async function deleteMessageById(channel: TextChannel, messageId: string): Promise<void> {
	try {
		const message = await channel.messages.fetch(messageId);
		await message.delete();
	} catch {
	}
}

async function updateLobbyMessage(session: GameSession, content: object): Promise<void> {
	if (!session.lobbyMessageId) return;
	try {
		const channel = await getGameChannel(session);
		if (!channel) return;
		const message = await channel.messages.fetch(session.lobbyMessageId);
		await message.edit(content as any);
	} catch {
	}
}

function advanceTurn(session: GameSession): void {
	session.currentPlayerIndex = (session.currentPlayerIndex + 1) % session.players.length;
	session.currentQuestionId = null;
	session.gamePhase = "turn-start";
}

export async function initializeLobby(
	interaction: ChatInputCommandInteraction,
): Promise<void> {
	const guildId = interaction.guildId!;
	const channelId = interaction.channelId;

	const session = createNewSession(guildId, channelId);

	const member = interaction.member as GuildMember;
	const voiceChannel = member?.voice?.channel;

	if (voiceChannel && (voiceChannel.type === ChannelType.GuildVoice || voiceChannel.type === ChannelType.GuildStageVoice)) {
		for (const [, vcMember] of voiceChannel.members) {
			if (!vcMember.user.bot) {
				session.players.push({ id: vcMember.id, displayName: vcMember.displayName });
			}
		}
	}

	setSession(session);

	await interaction.reply(buildLobbyMessage(session) as any);
	const reply = await interaction.fetchReply();
	session.lobbyMessageId = reply.id;
	setSession(session);
}

export async function handleJoin(
	interaction: ButtonInteraction,
	session: GameSession,
): Promise<void> {
	const alreadyIn = session.players.some(p => p.id === interaction.user.id);
	if (alreadyIn) {
		await interaction.reply({ content: "You're already in the game!", ephemeral: true });
		return;
	}

	const member = interaction.member as GuildMember;
	session.players.push({
		id: interaction.user.id,
		displayName: member?.displayName ?? interaction.user.displayName,
	});
	setSession(session);
	await interaction.update(buildLobbyMessage(session) as any);
}

export async function handleOptOut(
	interaction: ButtonInteraction,
	session: GameSession,
): Promise<void> {
	const wasRemoved = removePlayerFromSession(session, interaction.user.id);
	if (!wasRemoved) {
		await interaction.reply({ content: "You're not in the game.", ephemeral: true });
		return;
	}
	setSession(session);
	await interaction.update(buildLobbyMessage(session) as any);
}

export async function handleToggleNSFW(
	interaction: ButtonInteraction,
	session: GameSession,
): Promise<void> {
	session.isNSFWAllowed = !session.isNSFWAllowed;
	setSession(session);
	await interaction.update(buildLobbyMessage(session) as any);
}

export async function handleAddPlayer(
	interaction: ButtonInteraction,
	session: GameSession,
): Promise<void> {
	const selectMenu = new UserSelectMenuBuilder()
		.setCustomId(ButtonIds.addPlayerSelect(session.guildId))
		.setPlaceholder("Select players to add")
		.setMinValues(1)
		.setMaxValues(10);

	const row = new ActionRowBuilder<UserSelectMenuBuilder>().addComponents(selectMenu);

	await interaction.reply({
		content: "Who would you like to add to the game?",
		components: [row as any],
		ephemeral: true,
	});
}

export async function handleAddPlayerSelect(
	interaction: UserSelectMenuInteraction,
	session: GameSession,
): Promise<void> {
	const added: string[] = [];

	for (const [userId, user] of interaction.users) {
		if (user.bot) continue;
		if (session.players.some(p => p.id === userId)) continue;

		let displayName = user.displayName;
		const cachedMember = interaction.guild?.members.cache.get(userId);
		if (cachedMember) displayName = cachedMember.displayName;

		session.players.push({ id: userId, displayName });
		added.push(`<@${userId}>`);
	}

	setSession(session);
	await updateLobbyMessage(session, buildLobbyMessage(session));

	const confirmation = added.length > 0
		? `Added ${added.join(", ")} to the game!`
		: "Those players are already in the game.";

	await interaction.update({ content: confirmation, components: [] });
}

export async function handleRemovePlayer(
	interaction: ButtonInteraction,
	session: GameSession,
): Promise<void> {
	if (session.players.length === 0) {
		await interaction.reply({ content: "There are no players to remove.", ephemeral: true });
		return;
	}

	const options = session.players.map(p => ({
		label: p.displayName,
		value: p.id,
	}));

	const selectMenu = new StringSelectMenuBuilder()
		.setCustomId(ButtonIds.removePlayerSelect(session.guildId))
		.setPlaceholder("Select a player to remove")
		.addOptions(options);

	const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu);

	await interaction.reply({
		content: "Who would you like to remove from the game?",
		components: [row as any],
		ephemeral: true,
	});
}

export async function handleRemovePlayerSelect(
	interaction: StringSelectMenuInteraction,
	session: GameSession,
): Promise<void> {
	const playerId = interaction.values[0];
	const player = session.players.find(p => p.id === playerId);

	removePlayerFromSession(session, playerId);
	setSession(session);
	await updateLobbyMessage(session, buildLobbyMessage(session));

	const name = player ? player.displayName : "That player";
	await interaction.update({ content: `${name} has been removed from the game.`, components: [] });
}

export async function handleStartGame(
	interaction: ButtonInteraction,
	session: GameSession,
): Promise<void> {
	if (session.players.length === 0) {
		await interaction.reply({ content: "Add at least one player before starting!", ephemeral: true });
		return;
	}

	session.gamePhase = "turn-start";
	session.currentPlayerIndex = 0;
	session.questionIndexMap = buildQuestionIndexMap(session.isNSFWAllowed);
	setSession(session);

	await interaction.deferUpdate();

	const channel = await getGameChannel(session);
	if (!channel) return;

	const turnMsg = await channel.send(buildTurnMessage(session) as any);
	session.turnMessageId = turnMsg.id;
	setSession(session);
}

export async function handleRollQuestion(
	interaction: ButtonInteraction,
	session: GameSession,
): Promise<void> {
	const question = getRandomQuestionFromMap(session.questionIndexMap, session.usedQuestionIds);

	if (!question) {
		session.gamePhase = "question-shown";
		setSession(session);
		await interaction.update(buildExhaustedMessage(session) as any);
		return;
	}

	session.currentQuestionId = question.id;
	session.usedQuestionIds.add(question.id);
	session.gamePhase = "question-shown";
	setSession(session);

	await interaction.deferUpdate();

	const channel = await getGameChannel(session);
	if (!channel) return;

	const questionMsg = await channel.send(buildQuestionMessage(session, question) as any);
	session.questionMessageId = questionMsg.id;
	setSession(session);

	// Re-render the turn message so its buttons disable for the "question-shown" phase
	try {
		await interaction.editReply(buildTurnMessage(session) as any);
	} catch {
	}
}

export async function handlePickNumber(
	interaction: ButtonInteraction,
	session: GameSession,
): Promise<void> {
	const modal = new ModalBuilder()
		.setCustomId(`ng_number-modal_${session.guildId}`)
		.setTitle("Pick a Question Number");

	const maxNum = session.questionIndexMap.size;
	const input = new TextInputBuilder()
		.setCustomId("question-number")
		.setLabel(`Enter a question number (1–${maxNum})`)
		.setStyle(TextInputStyle.Short)
		.setPlaceholder(`e.g. ${Math.ceil(maxNum / 2)}`)
		.setRequired(true)
		.setMinLength(1)
		.setMaxLength(String(maxNum).length);

	modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(input));

	await interaction.showModal(modal);

	try {
		const submitted = await interaction.awaitModalSubmit({
			filter: i => i.user.id === interaction.user.id && i.customId === `ng_number-modal_${session.guildId}`,
			time: 60_000,
		});

		const inputValue = submitted.fields.getTextInputValue("question-number");
		const result = pickQuestionByNumber(inputValue, session.questionIndexMap, session.usedQuestionIds);

		// isFromMessage() narrows to the modal-submit type that exposes update()
		if (!submitted.isFromMessage()) return;

		if (result.error) {
			await submitted.update(buildTurnMessage(session, result.error) as any);
			return;
		}

		session.currentQuestionId = result.question!.id;
		session.usedQuestionIds.add(result.question!.id);
		session.gamePhase = "question-shown";
		setSession(session);

		await submitted.deferUpdate();

		const channel = await getGameChannel(session);
		if (!channel) return;

		const questionMsg = await channel.send(buildQuestionMessage(session, result.question!) as any);
		session.questionMessageId = questionMsg.id;
		setSession(session);

		// Re-render the turn message so its buttons disable for the "question-shown" phase
		try {
			await submitted.editReply(buildTurnMessage(session) as any);
		} catch {
		}
	} catch {
		// Modal timed out
	}
}

export async function handleSkipTurn(
	interaction: ButtonInteraction,
	session: GameSession,
): Promise<void> {
	const previousTurnMessageId = session.turnMessageId;

	advanceTurn(session);
	session.turnMessageId = null;
	setSession(session);

	await interaction.deferUpdate();

	const channel = await getGameChannel(session);
	if (!channel) return;

	if (previousTurnMessageId) {
		await deleteMessageById(channel, previousTurnMessageId);
	}

	const turnMsg = await channel.send(buildTurnMessage(session) as any);
	session.turnMessageId = turnMsg.id;
	setSession(session);
}

export async function handleNextPlayer(
	interaction: ButtonInteraction,
	session: GameSession,
): Promise<void> {
	const previousTurnMessageId = session.turnMessageId;
	const previousQuestionMessageId = session.questionMessageId;

	advanceTurn(session);
	session.turnMessageId = null;
	session.questionMessageId = null;
	setSession(session);

	await interaction.deferUpdate();

	const channel = await getGameChannel(session);
	if (!channel) return;

	if (previousQuestionMessageId) {
		await deleteMessageById(channel, previousQuestionMessageId);
	}
	if (previousTurnMessageId) {
		await deleteMessageById(channel, previousTurnMessageId);
	}

	const turnMsg = await channel.send(buildTurnMessage(session) as any);
	session.turnMessageId = turnMsg.id;
	setSession(session);
}

export async function handleEndGame(
	interaction: ButtonInteraction,
	session: GameSession,
): Promise<void> {
	const turnMessageId = session.turnMessageId;
	const questionMessageId = session.questionMessageId;
	const questionsAnswered = session.usedQuestionIds.size;

	deleteSession(session.guildId);

	await interaction.deferUpdate();

	const channel = await getGameChannel(session);
	if (channel) {
		if (questionMessageId) {
			await deleteMessageById(channel, questionMessageId);
		}
		if (turnMessageId) {
			await deleteMessageById(channel, turnMessageId);
		}
	}

	await updateLobbyMessage(session, buildGameEndMessage(questionsAnswered));
}
