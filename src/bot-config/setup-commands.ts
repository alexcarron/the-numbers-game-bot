import { REST, Routes } from "discord.js";
import { readdirSync, statSync } from "fs";
import { join, extname } from "path";
import { SlashCommand } from "../services/command-creation/slash-command";
import { logInfo, logSuccess, logError, logWarning } from "../utilities/logging-utils";
import { CLIENT_ID, DISCORD_TOKEN, GUILD_ID } from "./env-config";

function getAllCommandFiles(dir: string): string[] {
	const files: string[] = [];
	for (const entry of readdirSync(dir)) {
		const fullPath = join(dir, entry);
		if (statSync(fullPath).isDirectory()) {
			files.push(...getAllCommandFiles(fullPath));
		} else if ((extname(entry) === '.js' || extname(entry) === '.ts') && !entry.endsWith('.d.ts')) {
			files.push(fullPath);
		}
	}
	return files;
}

export async function setupCommands(commandsDir: string): Promise<void> {
	const files = getAllCommandFiles(commandsDir);

	for (const file of files) {
		const commandModule = require(file);

		for (const exported of Object.values(commandModule)) {
			if (!(exported instanceof SlashCommand)) continue;

			const command = exported.getCommand();

			if (command.isInDevelopment && !global.botStatus.isInDevelopmentMode) continue;

			global.commands.set(command.name, command);
			logInfo(`Loaded command: /${command.name}`);
		}
	}
}

export async function deployCommands(options: {
	guildOnly?: boolean;
	guildId?: string;
}): Promise<void> {
	const { guildOnly = false, guildId = GUILD_ID } = options;

	const rest = new REST().setToken(DISCORD_TOKEN);

	const globalCommands: object[] = [];
	const guildCommands: object[] = [];

	for (const command of global.commands.values()) {
		const commandData = command.data?.toJSON?.() ?? command.data;
		if (!commandData) {
			logWarning(`Command /${command.name} has no data — skipping deployment`);
			continue;
		}

		if (command.isServerBasedCommand() || guildOnly) {
			guildCommands.push(commandData);
		} else {
			globalCommands.push(commandData);
		}
	}

	try {
		if (globalCommands.length > 0 && !guildOnly) {
			await rest.put(Routes.applicationCommands(CLIENT_ID), { body: globalCommands });
			logSuccess(`Deployed ${globalCommands.length} global command(s)`);
		}

		if (guildCommands.length > 0 && guildId) {
			await rest.put(Routes.applicationGuildCommands(CLIENT_ID, guildId), { body: guildCommands });
			logSuccess(`Deployed ${guildCommands.length} guild command(s) to guild ${guildId}`);
		}
	} catch (error) {
		if (error instanceof Error) logError("Failed to deploy commands", error);
	}
}

export async function setupAndDeployCommands(commandsDir: string, options: {
	guildOnly?: boolean;
	guildId?: string;
} = {}): Promise<void> {
	await setupCommands(commandsDir);
	await deployCommands(options);
}
