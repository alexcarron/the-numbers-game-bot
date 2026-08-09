import { ButtonInteraction, StringSelectMenuInteraction, UserSelectMenuInteraction } from "discord.js";
import { doOnButtonPressed } from "../../event-listeners/on-button-pressed";
import { eventHandlers } from "../../event-listeners/event-listener-setup";
import { getSession } from "./session-store";
import { parseButtonId } from "./ui/button-ids";
import {
	handleAddPlayer,
	handleAddPlayerSelect,
	handleEndGame,
	handleJoin,
	handleNextPlayer,
	handleOptOut,
	handlePickNumber,
	handleRemovePlayer,
	handleRemovePlayerSelect,
	handleRollQuestion,
	handleSkipTurn,
	handleStartGame,
	handleToggleNSFW,
} from "./game-flow";

const IN_GAME_ACTIONS = new Set(["roll", "pick-number", "skip", "next", "end"]);

doOnButtonPressed(async (interaction: ButtonInteraction) => {
	const parsed = parseButtonId(interaction.customId);
	if (!parsed) return;

	const { action, guildId } = parsed;
	const session = getSession(guildId);

	if (!session) {
		await interaction.reply({ content: "No active game found in this server.", ephemeral: true });
		return;
	}

	if (IN_GAME_ACTIONS.has(action) && session.gamePhase !== "lobby") {
		const currentPlayer = session.players[session.currentPlayerIndex];
		if (interaction.user.id !== currentPlayer?.id) {
			await interaction.reply({
				content: `Only <@${currentPlayer?.id}> can interact during their turn.`,
				ephemeral: true,
			});
			return;
		}
	}

	switch (action) {
		case "join": return handleJoin(interaction, session);
		case "opt-out": return handleOptOut(interaction, session);
		case "toggle-nsfw": return handleToggleNSFW(interaction, session);
		case "add-player": return handleAddPlayer(interaction, session);
		case "remove-player": return handleRemovePlayer(interaction, session);
		case "start": return handleStartGame(interaction, session);
		case "roll": return handleRollQuestion(interaction, session);
		case "pick-number": return handlePickNumber(interaction, session);
		case "skip": return handleSkipTurn(interaction, session);
		case "next": return handleNextPlayer(interaction, session);
		case "end": return handleEndGame(interaction, session);
	}
});

eventHandlers.onUserSelectMenuSelected.addHandler(async (interaction: UserSelectMenuInteraction) => {
	const parsed = parseButtonId(interaction.customId);
	if (!parsed || parsed.action !== "add-select") return;

	const session = getSession(parsed.guildId);
	if (!session) {
		await interaction.update({ content: "No active game found.", components: [] });
		return;
	}

	return handleAddPlayerSelect(interaction, session);
});

eventHandlers.onMenuOptionSelected.addHandler(async (interaction: StringSelectMenuInteraction) => {
	const parsed = parseButtonId(interaction.customId);
	if (!parsed || parsed.action !== "remove-select") return;

	const session = getSession(parsed.guildId);
	if (!session) {
		await interaction.update({ content: "No active game found.", components: [] });
		return;
	}

	return handleRemovePlayerSelect(interaction, session);
});
