import { ApplicationCommandOptionChoiceData, AutocompleteInteraction } from "discord.js";
import { isStrings, isStringToStringRecord } from "../../utilities/types/type-guards";
import { findStringsContaining, truncateText } from "../../utilities/string-manipulation-utils";
import { Parameter } from "./parameter";

export type AutocompleteChoicesResolvable =
	| string[]
	| { [name: string]: string }
	| { name: string; value: string }[];

export function isAutocompleteForParameter(
	autocompleteInteraction: AutocompleteInteraction,
	parameter: Parameter
): boolean {
	const focusedParameter = autocompleteInteraction.options.getFocused(true);
	return focusedParameter.name === parameter.name;
}

export function getEnteredValue(interaction: AutocompleteInteraction): string {
	return interaction.options.getFocused(true).value;
}

export function getEnteredValueOfParameter(
	interaction: AutocompleteInteraction,
	parameterName: string
): string {
	const focusedParameter = interaction.options.getFocused(true);
	if (focusedParameter.name !== parameterName) return "";
	return focusedParameter.value;
}

export function getEnteredValueOfParameters(
	interaction: AutocompleteInteraction
): Record<string, string> {
	const parameters = interaction.options.data;
	const enteredValues: Record<string, string> = {};
	for (const parameter of parameters) {
		enteredValues[parameter.name] = parameter.value?.toString() ?? '';
	}
	return enteredValues;
}

export function toAutocompleteChoices(
	autocompleteChoicesResolvable: AutocompleteChoicesResolvable
): ApplicationCommandOptionChoiceData[] {
	if (isStrings(autocompleteChoicesResolvable)) {
		return autocompleteChoicesResolvable.map(value => ({
			name: truncateText(value, 100),
			value,
		}));
	} else if (isStringToStringRecord(autocompleteChoicesResolvable)) {
		return Object.entries(autocompleteChoicesResolvable).map(([name, value]) => ({
			name: truncateText(name, 100),
			value,
		}));
	} else {
		return autocompleteChoicesResolvable.map(choice => ({
			...choice,
			name: truncateText(choice.name, 100),
		}));
	}
}

export function filterAutocompleteByEnteredValue(
	autocompleteChoices: ApplicationCommandOptionChoiceData[],
	enteredValue: string
): ApplicationCommandOptionChoiceData[] {
	const autocompleteNames = autocompleteChoices.map(choice => choice.name);
	const filteredAutocompleteNames = findStringsContaining(enteredValue, autocompleteNames);
	return autocompleteChoices.filter(choice => filteredAutocompleteNames.includes(choice.name));
}

export function limitAutocompleteChoices(
	autocompleteChoices: ApplicationCommandOptionChoiceData[],
	limit: number = 25
): ApplicationCommandOptionChoiceData[] {
	return autocompleteChoices.slice(0, limit);
}
