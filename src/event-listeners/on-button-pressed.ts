import { ButtonInteraction, Interaction, InteractionType } from "discord.js";
import { eventHandlers, Handler } from "./event-listener-setup";

export function doOnButtonPressed(doOnButtonPressed: Handler<ButtonInteraction>): void
export function doOnButtonPressed(buttonID: string, doOnButtonPressed: Handler<ButtonInteraction>): void

export function doOnButtonPressed(
	idOrDoOnButtonPressed: string | Handler<ButtonInteraction>,
	maybeDoOnButtonPressed?: Handler<ButtonInteraction>
): void {
	if (typeof idOrDoOnButtonPressed === "string") {
		eventHandlers.onButtonPressed.addHandlerForID(idOrDoOnButtonPressed, maybeDoOnButtonPressed!);
	} else {
		eventHandlers.onButtonPressed.addHandler(idOrDoOnButtonPressed);
	}
}

export const isButtonPressedEvent = (interaction: Interaction): interaction is ButtonInteraction =>
	interaction.type === InteractionType.MessageComponent && interaction.isButton();
