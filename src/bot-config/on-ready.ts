import { logSetup, resetSetupRows, logSuccess } from "../utilities/logging-utils";
import { getTotalCount } from "../services/numbers-game/question-pool";

export async function onClientReady(): Promise<void> {
	logSuccess(`Logged in as ${global.client.user?.tag}`);

	await Promise.all([
		logSetup("Questions", () => {
			const count = getTotalCount();
			return `Loaded ${count} questions`;
		}),
	]);
	resetSetupRows();

	global.botStatus.isOn = true;
}
