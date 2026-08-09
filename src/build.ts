import { join } from "path";
import { setupClient } from "./bot-config/setup-client";
import { setupAndDeployCommands } from "./bot-config/setup-commands";
import { logSuccess } from "./utilities/logging-utils";

const DEPLOY_GUILD_OPTIONS = ["--guild", "-g"];
const DEVELOPMENT_OPTIONS = ["--development", "--dev"];

const commandArguments = process.argv.slice(2);
const isGuildDeploy = commandArguments.some(arg => DEPLOY_GUILD_OPTIONS.includes(arg));
const isDevelopment = commandArguments.some(arg => DEVELOPMENT_OPTIONS.includes(arg));

const COMMANDS_DIR = join(__dirname, "commands");

async function deploy() {
	await setupClient();

	if (isDevelopment) {
		global.botStatus.isInDevelopmentMode = true;
	}

	await setupAndDeployCommands(COMMANDS_DIR, { guildOnly: isGuildDeploy });

	logSuccess("Command deployment complete");
	process.exit(0);
}

deploy().catch(error => {
	console.error("Deployment failed:", error);
	process.exit(1);
});
