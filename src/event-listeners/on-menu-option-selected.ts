import { Interaction, InteractionType, StringSelectMenuInteraction } from "discord.js";
import { eventHandlers, Handler } from "./event-listener-setup";

export function doOnMenuOptionSelected(doOnMenuOptionSelected: Handler<StringSelectMenuInteraction>): void
export function doOnMenuOptionSelected(menuID: string, doOnMenuOptionSelected: Handler<StringSelectMenuInteraction>): void

export function doOnMenuOptionSelected(
	idOrDoOnMenuOptionSelected: string | Handler<StringSelectMenuInteraction>,
	maybeDoOnMenuOptionSelected?: Handler<StringSelectMenuInteraction>
): void {
	if (typeof idOrDoOnMenuOptionSelected === "string") {
		eventHandlers.onMenuOptionSelected.addHandlerForID(idOrDoOnMenuOptionSelected, maybeDoOnMenuOptionSelected!);
	} else {
		eventHandlers.onMenuOptionSelected.addHandler(idOrDoOnMenuOptionSelected);
	}
}

export const isMenuOptionSelectedEvent = (interaction: Interaction): interaction is StringSelectMenuInteraction =>
	interaction.type === InteractionType.MessageComponent && interaction.isStringSelectMenu();
