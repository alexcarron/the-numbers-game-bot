import { ComponentBuilder, Message, MessageCreateOptions, TextBasedChannel, TextChannel } from 'discord.js';
import { deleteAllMessagesInChannel, setChannelMessage, toMessageEditFromCreateOptions } from "../discord-action-utils";
import { fetchMessageWithComponent } from "../discord-fetch-utils";
import { InvalidArgumentError } from "../error-utils";

export abstract class DiscordInterface {
	public readonly id: string;
	protected message?: Message;
	protected channel?: TextChannel;

	constructor({ id }: { id: string }) {
		this.id = id;
	}

	abstract getComponents(): Record<string,
		| ComponentBuilder
		| Array<ComponentBuilder>
		| Record<string, ComponentBuilder>
	>;

	abstract getMessageContents(): MessageCreateOptions;

	async sendIn(channel: TextChannel): Promise<Message> {
		const messageContents = this.getMessageContents();
		this.channel = channel;
		this.message = await channel.send(messageContents);
		return this.message;
	}

	async setIn(channel: TextChannel): Promise<Message> {
		const messageContents = this.getMessageContents();
		this.channel = channel;
		this.message = await setChannelMessage(channel, messageContents);
		return this.message;
	}

	async setNewMessageIn(channel: TextChannel): Promise<Message> {
		await deleteAllMessagesInChannel(channel);
		return await this.sendIn(channel);
	}

	private async resolveMessage({ message, channel }: {
		message?: Message;
		channel?: TextBasedChannel;
	}): Promise<Message> {
		const maybeChannel = channel ?? this.channel;
		let maybeMessage = message ?? this.message ?? null;

		if (maybeChannel !== undefined) {
			const messageFound = await fetchMessageWithComponent({ channel: maybeChannel, componentID: this.id });
			if (messageFound === null)
				throw new InvalidArgumentError(`No message found in channel ${maybeChannel.id} with component ID ${this.id}`);
			maybeMessage = messageFound;
		}

		if (!maybeMessage) throw new InvalidArgumentError('You must provide a message to regenerate the interface.');

		return maybeMessage;
	}

	async regenerate({ message, channel }: { message?: Message; channel?: TextBasedChannel }) {
		message = await this.resolveMessage({ message, channel });
		const messageContents = this.getMessageContents();
		await message.edit(toMessageEditFromCreateOptions(messageContents));
	}

	async delete({ message, channel }: { message?: Message; channel?: TextBasedChannel }) {
		message = await this.resolveMessage({ message, channel });
		await message.delete();
	}
}
