/* eslint-disable no-var */
declare var botStatus: {
	isOn: boolean;
	isSleep: boolean;
	isInDevelopmentMode: boolean;
	testUsersAndDevelopers: string[];
};

declare var client: import("discord.js").Client;
declare var cooldowns: import("discord.js").Collection<import("discord.js").Snowflake, import("discord.js").Collection<string, number>>;
declare var commands: import("discord.js").Collection<string, import("../../services/command-creation/slash-command").SlashCommand>;
