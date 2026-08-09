import { ButtonInteraction, ButtonStyle, MessageCreateOptions, StringSelectMenuInteraction } from "discord.js";
import { DiscordSelectMenuOption } from "../constants/discord-interface.constants";
import { DiscordInterface } from "./discord-interface";
import { InvalidArgumentError } from "../error-utils";
import { isStrings } from "../types/type-guards";
import { ActionRowBuilder, ButtonBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder } from "@discordjs/builders";
import { doOnMenuOptionSelected } from "../../event-listeners/on-menu-option-selected";
import { doOnButtonPressed } from "../../event-listeners/on-button-pressed";

export const NUM_OPTIONS_PER_SELECT_MENU = 25;

export class DiscordSelectMenu extends DiscordInterface {
	private promptText: string;
	private placeholderText: string;
	private options: DiscordSelectMenuOption[];
	private onOptionSelected: (interaction: StringSelectMenuInteraction) => Promise<void>;

	constructor({
		promptText,
		placeholderText,
		menuID,
		options,
		onOptionSelected,
	}: {
		promptText: string;
		placeholderText?: string;
		menuID: string;
		options: string[] | { label: string; value: string }[];
		onOptionSelected: (interaction: StringSelectMenuInteraction) => Promise<void>;
	}) {
		super({ id: menuID });

		this.promptText = promptText;
		this.placeholderText = placeholderText ?? 'Select an option...';

		if (options.length === 0)
			throw new InvalidArgumentError('DiscordSelectMenu: options must not be empty.');

		if (isStrings(options))
			options = options.map((option) => ({ label: option, value: option }));

		this.options = options;
		this.onOptionSelected = onOptionSelected;
	}

	get previousPageButtonID(): string { return `${this.id}-previous-page`; }
	get nextPageButtonID(): string { return `${this.id}-next-page`; }

	private get totalPages(): number {
		return Math.ceil(this.options.length / NUM_OPTIONS_PER_SELECT_MENU);
	}

	private getOptionsForPage(numPage: number): Array<{ label: string; value: string }> {
		if (numPage < 0 || numPage >= this.totalPages)
			throw new InvalidArgumentError(`getOptionsForPage: numPage must be between 0 and ${this.totalPages - 1}.`);
		return this.options.slice(numPage * NUM_OPTIONS_PER_SELECT_MENU, (numPage + 1) * NUM_OPTIONS_PER_SELECT_MENU);
	}

	getComponents({ numPage = 0 }: { numPage?: number } = {}): {
		selectMenu: StringSelectMenuBuilder;
		previousButton: ButtonBuilder;
		nextButton: ButtonBuilder;
	} {
		return {
			selectMenu: this.getSelectMenu({ numPage }),
			previousButton: this.getPreviousButton({ numPage }),
			nextButton: this.getNextButton({ numPage }),
		};
	}

	async updateOnNewPage({ buttonInteraction, newPageNum }: { buttonInteraction: ButtonInteraction; newPageNum: number }) {
		if (newPageNum >= 0 && newPageNum < this.totalPages) {
			const newComponents = this.getComponents({ numPage: newPageNum });
			await buttonInteraction.update({
				components: [
					new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(newComponents.selectMenu),
					new ActionRowBuilder<ButtonBuilder>().addComponents(newComponents.previousButton, newComponents.nextButton),
				],
			});
		} else {
			await buttonInteraction.deferUpdate();
		}
	}

	getSelectMenu({ numPage = 0 }: { numPage?: number } = {}): StringSelectMenuBuilder {
		const paginatedOptions = this.getOptionsForPage(numPage);
		const selectMenu = new StringSelectMenuBuilder()
			.setCustomId(this.id)
			.setPlaceholder(this.placeholderText)
			.addOptions(paginatedOptions.map((option) => new StringSelectMenuOptionBuilder(option)));
		doOnMenuOptionSelected(this.id, this.onOptionSelected);
		return selectMenu;
	}

	getPreviousButton({ numPage = 0 }: { numPage?: number } = {}): ButtonBuilder {
		const previousButton = new ButtonBuilder()
			.setCustomId(this.previousPageButtonID)
			.setLabel('◀ Previous')
			.setStyle(ButtonStyle.Secondary)
			.setDisabled(numPage === 0);

		doOnButtonPressed(this.previousPageButtonID, async (buttonInteraction) => {
			await this.updateOnNewPage({ buttonInteraction, newPageNum: numPage - 1 });
		});

		return previousButton;
	}

	getNextButton({ numPage = 0 }: { numPage?: number } = {}): ButtonBuilder {
		const nextButton = new ButtonBuilder()
			.setCustomId(this.nextPageButtonID)
			.setLabel('Next ▶')
			.setStyle(ButtonStyle.Secondary)
			.setDisabled(numPage >= this.totalPages - 1);

		doOnButtonPressed(this.nextPageButtonID, async (buttonInteraction) => {
			await this.updateOnNewPage({ buttonInteraction, newPageNum: numPage + 1 });
		});

		return nextButton;
	}

	getMessageContents(): MessageCreateOptions {
		const { selectMenu, previousButton, nextButton } = this.getComponents();
		return {
			content: this.promptText,
			components: [
				new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu),
				new ActionRowBuilder<ButtonBuilder>().addComponents(previousButton, nextButton),
			],
		};
	}
}
