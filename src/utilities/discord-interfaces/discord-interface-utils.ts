import { getRandomUUID } from "../random-utils";
import { ActionRowBuilder, ModalBuilder, TextInputBuilder } from "@discordjs/builders";
import { ButtonInteraction, ButtonStyle, CommandInteraction, MessageComponentInteraction, ModalSubmitInteraction, TextInputStyle } from "discord.js";
import { throwIfNotError } from "../error-utils";
import { InteractionWithModalSupport } from "../constants/discord-interface.constants";
import { logError } from "../logging-utils";
import { mapToObject } from "../data-structure-utils";
import { editReplyToInteraction, replyToInteraction } from "../discord-action-utils";
import { DiscordButtons } from "./discord-buttons";

export async function showModalWithTextInputs<
	TextInputs extends readonly {
		id: string;
		label: string;
		initialValue: string;
		maxLength?: number;
	}[]
>({
	interaction,
	id,
	title,
	textInputs,
	onModalSubmitted,
	timeout = 600_000,
}: {
	interaction: InteractionWithModalSupport;
	id?: string;
	title: string;
	textInputs: TextInputs;
	onModalSubmitted: (args:
		& { interaction: ModalSubmitInteraction }
		& { [TextInput in TextInputs[number] as `${TextInput['id']}Value`]: string }
	) => Promise<unknown>;
	timeout?: number;
}) {
	const modalID = id ?? `modal-${getRandomUUID()}`;
	if (title.length > 45) title = title.substring(0, 45);

	const modal = new ModalBuilder().setCustomId(modalID).setTitle(title);

	const modalTextInputs = textInputs.map(({ id, label, initialValue, maxLength }) => {
		if (label.length > 45) label = label.substring(0, 45);

		const textInput = new TextInputBuilder()
			.setCustomId(id)
			.setLabel(label)
			.setPlaceholder(initialValue)
			.setValue(initialValue)
			.setRequired(true)
			.setStyle(TextInputStyle.Paragraph);

		if (maxLength) textInput.setMaxLength(maxLength);
		return textInput;
	});

	const textInputsActionRows = modalTextInputs.map(
		(modalTextInput) => new ActionRowBuilder<TextInputBuilder>().addComponents(modalTextInput)
	);

	modal.addComponents(textInputsActionRows);

	let submittedInteraction: ModalSubmitInteraction;
	try {
		await interaction.showModal(modal);

		submittedInteraction = await interaction.awaitModalSubmit({
			filter: (submitInteraction) =>
				submitInteraction.customId === modalID && submitInteraction.user.id === interaction.user.id,
			time: timeout,
		});

		if (submittedInteraction instanceof ModalSubmitInteraction) {
			const textInputsValues = mapToObject(textInputs, ({ id }) => ({
				[`${id}Value`]: submittedInteraction.fields.getTextInputValue(id),
			}));

			await onModalSubmitted({
				interaction: submittedInteraction,
				...textInputsValues as { [TextInput in TextInputs[number] as `${TextInput['id']}Value`]: string },
			});
		}
	} catch (error) {
		throwIfNotError(error);
		logError(`Error while waiting for user to submit modal`, error);
	}
}

export async function confirmInteraction({
	interactionToConfirm,
	confirmPromptText,
	confirmButtonText,
	cancelButtonText,
	confirmButtonStyle,
	cancelButtonStyle,
	onConfirm,
	onCancel,
}: {
	interactionToConfirm: CommandInteraction | MessageComponentInteraction | ModalSubmitInteraction | ButtonInteraction;
	confirmPromptText: string;
	confirmButtonText: string;
	cancelButtonText: string;
	confirmButtonStyle?: ButtonStyle;
	cancelButtonStyle?: ButtonStyle;
	onConfirm: string | ((buttonInteraction: ButtonInteraction) => any);
	onCancel: string | ((buttonInteraction: ButtonInteraction) => any);
}) {
	const buttons = new DiscordButtons({
		promptText: confirmPromptText,
		buttons: [
			{
				id: `confirm-${getRandomUUID()}`,
				label: confirmButtonText,
				style: confirmButtonStyle ?? ButtonStyle.Success,
				onButtonPressed: async (buttonInteraction: ButtonInteraction) => {
					if (typeof onConfirm === 'string') {
						return await editReplyToInteraction(interactionToConfirm, { content: onConfirm, components: [] });
					}
					return await onConfirm(buttonInteraction);
				},
			},
			{
				id: `cancel-${getRandomUUID()}`,
				label: cancelButtonText,
				style: cancelButtonStyle ?? ButtonStyle.Danger,
				onButtonPressed: async (buttonInteraction: ButtonInteraction) => {
					if (typeof onCancel === 'string') {
						return await editReplyToInteraction(interactionToConfirm, { content: onCancel, components: [] });
					}
					return await onCancel(buttonInteraction);
				},
			},
		],
	});

	await replyToInteraction(interactionToConfirm, buttons.getMessageContents());
}
