import {
	ChannelType,
	Client,
	Events,
	ButtonInteraction,
	StringSelectMenuInteraction,
	UserSelectMenuInteraction,
	Message,
	Interaction,
} from "discord.js";
import { onNormalMessageSent } from "./on-normal-message-sent";
import { onDmReceived } from "./on-dm-received";
import { onSlashCommandExecuted } from "./on-slash-command-executed";
import { onSlashCommandAutocomplete } from "./on-slash-command-autocomplete";
import { isButtonPressedEvent } from "./on-button-pressed";
import { onUserJoinsServer } from "./on-user-joins-server";
import { onMessageDeleted } from "./on-message-deleted";
import { isMenuOptionSelectedEvent } from "./on-menu-option-selected";

export type Handler<EventType> = (event: EventType) => Promise<unknown>;

type EventHandler<EventType> = {
	handlers: {
		all: Handler<EventType>[];
		byID: { [id: string]: Handler<EventType> };
	};
	addHandler(handler: Handler<EventType>): void;
	addHandlerForID(id: string, handler: Handler<EventType>): void;
	runHandlers(event: EventType): Promise<void>;
};

function createEventHandler<EventType>(): EventHandler<EventType> {
	const eventHandler: EventHandler<EventType> = {
		handlers: {
			all: [],
			byID: {},
		},
		addHandler(handler) {
			this.handlers.all.push(handler);
		},
		addHandlerForID(id, handler) {
			this.handlers.byID[id] = handler;
		},
		async runHandlers(event) {
			for (const handler of this.handlers.all) {
				await handler(event);
			}

			if (
				typeof event === "object" &&
				event !== null &&
				"customId" in event &&
				typeof (event as any).customId === "string"
			) {
				const eventID = (event as any).customId;
				const handler = this.handlers.byID[eventID];
				if (handler) await handler(event);
			}
		},
	};

	eventHandler.addHandler = eventHandler.addHandler.bind(eventHandler);
	eventHandler.runHandlers = eventHandler.runHandlers.bind(eventHandler);

	return eventHandler;
}

export const eventHandlers = {
	onButtonPressed: createEventHandler<ButtonInteraction>(),
	onMenuOptionSelected: createEventHandler<StringSelectMenuInteraction>(),
	onUserSelectMenuSelected: createEventHandler<UserSelectMenuInteraction>(),
};

const isDM = (message: Message): message is Message<false> =>
	message.channel.type === ChannelType.DM;

const isSlashCommand = (interaction: Interaction) => interaction.isChatInputCommand();
const isSlashCommandAutoComplete = (interaction: Interaction) => interaction.isAutocomplete();
const isUserSelectMenuEvent = (interaction: Interaction): interaction is UserSelectMenuInteraction =>
	interaction.isUserSelectMenu();

const setupInteractionCreateListener = (client: Client) => {
	client.on(Events.InteractionCreate, async (interaction) => {
		if (isSlashCommand(interaction)) await onSlashCommandExecuted(interaction);
		if (isSlashCommandAutoComplete(interaction)) await onSlashCommandAutocomplete(interaction);
		if (isButtonPressedEvent(interaction)) await eventHandlers.onButtonPressed.runHandlers(interaction);
		if (isMenuOptionSelectedEvent(interaction)) await eventHandlers.onMenuOptionSelected.runHandlers(interaction);
		if (isUserSelectMenuEvent(interaction)) await eventHandlers.onUserSelectMenuSelected.runHandlers(interaction);
	});
};

const setupMessageSentListener = (client: Client) => {
	client.on(Events.MessageCreate, async (message) => {
		if (isDM(message)) {
			await onDmReceived(message);
			return;
		}
		await onNormalMessageSent(message as Message<true>);
	});
};

const setupGuildMemberAddListener = (client: Client) => {
	client.on(Events.GuildMemberAdd, async (guildMember) => {
		await onUserJoinsServer(guildMember);
	});
};

const setupMessageDeleteListener = (client: Client) => {
	client.on(Events.MessageDelete, (message) => {
		if (message.partial) return;
		// @ts-ignore
		onMessageDeleted(message);
	});
};

export const setupEventListeners = (client: Client) => {
	setupInteractionCreateListener(client);
	setupMessageSentListener(client);
	setupGuildMemberAddListener(client);
	setupMessageDeleteListener(client);
};
