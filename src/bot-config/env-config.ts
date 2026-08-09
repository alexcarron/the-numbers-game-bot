import dotenv from "dotenv";

dotenv.config();

function requireEnv(key: string): string {
	const value = process.env[key];
	if (!value) throw new Error(`Missing required environment variable: ${key}`);
	return value;
}

function optionalEnv(key: string, defaultValue: string = ""): string {
	return process.env[key] ?? defaultValue;
}

export const DISCORD_TOKEN = requireEnv("DISCORD_TOKEN");
export const CLIENT_ID = requireEnv("CLIENT_ID");

// Only required when deploying guild-scoped commands
export const GUILD_ID = optionalEnv("GUILD_ID");

// Comma-separated Discord user IDs for developers (e.g. "123,456,789")
export const DEVELOPER_IDS: string[] = optionalEnv("DEVELOPER_IDS")
	.split(",")
	.map(id => id.trim())
	.filter(Boolean);
