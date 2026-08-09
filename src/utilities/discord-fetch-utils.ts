import {
	CategoryChannel,
	ChannelType,
	Guild,
	Message,
	Role,
	TextBasedChannel,
	TextChannel,
	User,
} from "discord.js";
import { logError } from "./logging-utils";

export async function fetchChannel(
	guild: Guild,
	channelId: string
): Promise<TextChannel | null> {
	try {
		const channel = await guild.channels.fetch(channelId);
		if (!channel || channel.type !== ChannelType.GuildText) return null;
		return channel as TextChannel;
	} catch (error) {
		if (error instanceof Error) logError(`fetchChannel: Failed to fetch channel ${channelId}`, error);
		return null;
	}
}

export async function fetchUser(userId: string): Promise<User | null> {
	try {
		return await global.client.users.fetch(userId);
	} catch (error) {
		if (error instanceof Error) logError(`fetchUser: Failed to fetch user ${userId}`, error);
		return null;
	}
}

export async function fetchGuild(guildId: string): Promise<Guild | null> {
	try {
		return await global.client.guilds.fetch(guildId);
	} catch (error) {
		if (error instanceof Error) logError(`fetchGuild: Failed to fetch guild ${guildId}`, error);
		return null;
	}
}

export async function fetchAllMessagesInChannel(
	channel: TextBasedChannel
): Promise<Message[]> {
	const messages: Message[] = [];
	let lastId: string | undefined;

	while (true) {
		const options: { limit: number; before?: string } = { limit: 100 };
		if (lastId) options.before = lastId;

		const batch = await channel.messages.fetch(options);
		if (batch.size === 0) break;

		messages.push(...batch.values());
		lastId = batch.last()?.id;
	}

	return messages;
}

export async function getEveryoneRole(guild: Guild): Promise<Role | null> {
	return guild.roles.everyone ?? null;
}

export async function fetchCategory(
	guild: Guild,
	categoryId: string
): Promise<CategoryChannel | null> {
	try {
		const channel = await guild.channels.fetch(categoryId);
		if (!channel || channel.type !== ChannelType.GuildCategory) return null;
		return channel as CategoryChannel;
	} catch (error) {
		if (error instanceof Error) logError(`fetchCategory: Failed to fetch category ${categoryId}`, error);
		return null;
	}
}

export async function fetchChannelsInCategory(
	guild: Guild,
	categoryId: string
): Promise<TextChannel[]> {
	const category = await fetchCategory(guild, categoryId);
	if (!category) return [];

	return category.children.cache
		.filter(channel => channel.type === ChannelType.GuildText)
		.map(channel => channel as TextChannel);
}

export async function fetchMessageWithComponent({
	channel,
	componentID,
}: {
	channel: TextBasedChannel;
	componentID: string;
}): Promise<Message | null> {
	const messages = await fetchAllMessagesInChannel(channel);
	return messages.find(message =>
		message.components.some(row =>
			'components' in row && row.components.some(component => 'customId' in component && component.customId === componentID)
		)
	) ?? null;
}
