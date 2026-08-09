import {
	Client,
	ClientOptions,
	Collection,
	GatewayIntentBits,
	Partials,
} from "discord.js";
import { DISCORD_TOKEN } from "./env-config";
import { initialBotStatus } from "./bot-status";

const DEFAULT_INTENTS: GatewayIntentBits[] = [
	GatewayIntentBits.Guilds,
	GatewayIntentBits.GuildMessages,
	GatewayIntentBits.GuildMembers,
	GatewayIntentBits.MessageContent,
	GatewayIntentBits.DirectMessages,
];

const DEFAULT_PARTIALS: Partials[] = [
	Partials.Channel,
	Partials.Message,
];

export async function setupClient(options: Partial<ClientOptions> = {}): Promise<Client> {
	global.botStatus = { ...initialBotStatus };
	global.cooldowns = new Collection();
	global.commands = new Collection();

	const client = new Client({
		intents: DEFAULT_INTENTS,
		partials: DEFAULT_PARTIALS,
		...options,
	});

	global.client = client;

	await client.login(DISCORD_TOKEN);
	return client;
}
