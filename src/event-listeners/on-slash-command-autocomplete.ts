import { AutocompleteInteraction } from "discord.js";
import { logError } from "../utilities/logging-utils";

export async function onSlashCommandAutocomplete(interaction: AutocompleteInteraction): Promise<void> {
	const command = global.commands.get(interaction.commandName);
	if (!command) return;

	try {
		await command.handleAutocomplete(interaction);
	} catch (error) {
		if (error instanceof Error) {
			logError(`Error handling autocomplete for /${interaction.commandName}`, error);
		}
	}
}
