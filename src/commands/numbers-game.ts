import { SlashCommand } from "../services/command-creation/slash-command";
import { hasSession } from "../services/numbers-game/session-store";
import { initializeLobby } from "../services/numbers-game/game-flow";

// Side-effect import: registers all button/select-menu handlers for the numbers game
import "../services/numbers-game/button-handler";

export const numbersGame = new SlashCommand({
	name: "numbers-game",
	description: "Start a Numbers Game session in this channel.",
	disableAutoDefer: true,
	execute: async (interaction) => {
		if (!interaction.guildId) {
			await interaction.reply({ content: "This command can only be used in a server.", ephemeral: true });
			return;
		}

		if (hasSession(interaction.guildId)) {
			await interaction.reply({
				content: "A Numbers Game is already running in this server! Use the buttons in the active game to join.",
				ephemeral: true,
			});
			return;
		}

		await initializeLobby(interaction);
	},
});
