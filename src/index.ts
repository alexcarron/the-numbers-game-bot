import { Events } from "discord.js";
import { join } from "path";
import { setupClient } from "./bot-config/setup-client";
import { setupCommands, setupAndDeployCommands } from "./bot-config/setup-commands";
import { setupEventListeners } from "./event-listeners/event-listener-setup";
import { onClientReady } from "./bot-config/on-ready";
import { logInfo } from "./utilities/logging-utils";

const DEPLOY_OPTIONS = ["--deploy", "-d"];
const GUILD_OPTIONS = ["--guild", "-g"];
const DEVELOPMENT_OPTIONS = ["--development", "--dev"];

const commandArguments = process.argv.slice(2);
const isDeploy = commandArguments.some(arg => DEPLOY_OPTIONS.includes(arg));
const isGuildDeploy = commandArguments.some(arg => GUILD_OPTIONS.includes(arg));
const isDevelopment = commandArguments.some(arg => DEVELOPMENT_OPTIONS.includes(arg));

const COMMANDS_DIR = join(__dirname, "commands");

async function start() {
	const client = await setupClient();

	if (isDevelopment) {
		global.botStatus.isInDevelopmentMode = true;
		logInfo("Running in development mode");
	}

	if (isDeploy) {
		await setupAndDeployCommands(COMMANDS_DIR, { guildOnly: isGuildDeploy });
	} else {
		await setupCommands(COMMANDS_DIR);
	}

	setupEventListeners(client);

	client.once(Events.ClientReady, async () => {
		await onClientReady();
	});
}

start().catch(console.error);
