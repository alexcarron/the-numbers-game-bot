import { AutocompleteInteraction, ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import { Parameter, ParamNameToType } from "./parameter";
import { toCamelFromKebabCase } from "../../utilities/string-manipulation-utils";
import { isString, isStringToStringRecord, isUndefined } from "../../utilities/types/type-guards";
import {
	filterAutocompleteByEnteredValue,
	getEnteredValueOfParameter,
	getEnteredValueOfParameters,
	isAutocompleteForParameter,
	limitAutocompleteChoices,
	toAutocompleteChoices,
} from "./autocomplete-utils";
import { deferInteraction, replyToInteraction } from "../../utilities/discord-action-utils";
import { attempt } from "../../utilities/error-utils";

function collectParameters<Parameters extends readonly Parameter[]>(
	interaction: ChatInputCommandInteraction,
	parameters: Parameters
): any {
	const out: Record<string, any> = {};

	for (const param of parameters) {
		const name = param.name;
		const functionParameterName = toCamelFromKebabCase(name);

		switch (param.type) {
			case 'string':
				out[functionParameterName] = interaction.options.getString(name, param.isRequired);
				break;
			case 'integer':
				out[functionParameterName] = interaction.options.getInteger(name, param.isRequired ?? false);
				break;
			case 'number':
				out[functionParameterName] = interaction.options.getNumber(name, param.isRequired ?? false);
				break;
			case 'boolean':
				out[functionParameterName] = interaction.options.getBoolean(name, param.isRequired ?? false);
				break;
			case 'user':
				out[functionParameterName] = interaction.options.getUser(name, param.isRequired ?? false);
				break;
			case 'role':
				out[functionParameterName] = interaction.options.getRole(name, param.isRequired ?? false);
				break;
			case 'channel':
				out[functionParameterName] = interaction.options.getChannel(name, param.isRequired ?? false);
				break;
			case 'attachment':
				out[functionParameterName] = interaction.options.getAttachment(name, param.isRequired ?? false);
				break;
			case 'mentionable':
				out[functionParameterName] = interaction.options.getMentionable(name, param.isRequired ?? false);
				break;
			case 'subcommand':
				try {
					const sub = interaction.options.getSubcommand(false);
					if (sub === name) {
						out[functionParameterName] = collectParameters(interaction, param.subparameters as Parameter[]);
					}
				} catch {
					// no subcommand present
				}
				break;
			default:
				out[functionParameterName] = interaction.options.getString(name, param.isRequired ?? false);
				break;
		}
	}

	return out;
}

export class SlashCommand<Parameters extends Parameter[] = Parameter[]> {
	public readonly name: string;
	public readonly description: string;
	public readonly cooldown: number;
	public readonly allowsDMs: boolean;
	public readonly required_servers: string[];
	public readonly required_channels: string[];
	public readonly required_categories: string[];
	public readonly required_roles: string[] | string[][];
	public required_permissions: bigint[];
	public readonly parameters: Parameters;
	public readonly isInDevelopment: boolean = false;
	public readonly isInUserTesting: boolean = false;
	public readonly isAutoDeffered: boolean = true;
	public readonly autocomplete: (interaction: AutocompleteInteraction) => Promise<any>;
	public readonly execute: (
		interaction: ChatInputCommandInteraction,
		parameters: ParamNameToType<Parameters>,
	) => Promise<unknown> | unknown;
	public data: any;

	constructor({
		name,
		description,
		cooldown = 0,
		allowsDMs = false,
		required_servers = [],
		required_channels = [],
		required_categories = [],
		required_roles = [],
		required_permissions = [],
		parameters = [] as unknown as Parameters,
		execute,
		autocomplete = async () => {},
		isInDevelopment = false,
		isInUserTesting = false,
		disableAutoDefer = false,
	}: {
		name: string;
		description: string;
		execute: (
			interaction: ChatInputCommandInteraction,
			parameters: ParamNameToType<Parameters>,
		) => Promise<unknown> | unknown;
		cooldown?: number;
		allowsDMs?: boolean;
		required_servers?: string[];
		required_channels?: string[];
		required_categories?: string[];
		required_roles?: string[] | string[][];
		required_permissions?: bigint[];
		parameters?: Parameters;
		autocomplete?: (interaction: AutocompleteInteraction) => Promise<any>;
		isInDevelopment?: boolean;
		isInUserTesting?: boolean;
		disableAutoDefer?: boolean;
	}) {
		this.name = name;
		this.description = description;
		this.cooldown = cooldown;
		this.allowsDMs = allowsDMs;
		this.required_servers = required_servers;
		this.required_channels = required_channels;
		this.required_categories = required_categories;
		this.required_roles = required_roles;
		this.required_permissions = required_permissions;
		this.parameters = parameters;
		this.execute = execute;
		this.autocomplete = autocomplete;
		this.isInDevelopment = isInDevelopment;
		this.isInUserTesting = isInUserTesting;
		this.isAutoDeffered = !disableAutoDefer;
	}

	getCommand(): this {
		const data = new SlashCommandBuilder()
			.setName(this.name)
			.setDescription(this.description);

		this.parameters.forEach(parameter => parameter.addToCommand(data));

		if (this.required_permissions && this.required_permissions.length > 0) {
			const default_member_permissions = this.required_permissions.reduce(
				(accum, permission) =>
					// @ts-ignore
					accum | permission,
				this.required_permissions[0]
			);
			// @ts-ignore
			data.setDefaultMemberPermissions(default_member_permissions);
		}

		data.setDMPermission(this.allowsDMs);
		this.data = data;
		return this;
	}

	isGlobalCommand(): boolean {
		return this.required_servers.length <= 0;
	}

	isServerBasedCommand(): boolean {
		return !this.isGlobalCommand();
	}

	getParamByName(name: string): Parameter | undefined {
		return this.parameters.find(parameter => parameter.name.toLowerCase() === name.toLowerCase());
	}

	async handleExecution(interaction: ChatInputCommandInteraction): Promise<any> {
		if (this.isAutoDeffered) {
			await attempt(deferInteraction(interaction)).ignoreError().execute();
		}

		const params = collectParameters(interaction, this.parameters);
		const result = await this.execute(interaction, params);

		if (isString(result)) await replyToInteraction(interaction, result);
	}

	async handleAutocomplete(interaction: AutocompleteInteraction): Promise<void> {
		for (const parameter of this.parameters) {
			if (
				!isUndefined(parameter.autocomplete) &&
				!isStringToStringRecord(parameter.autocomplete)
			) {
				if (!isAutocompleteForParameter(interaction, parameter)) continue;

				const enteredValue = getEnteredValueOfParameter(interaction, parameter.name);
				const user = interaction.user;
				const enteredValueByParameter = getEnteredValueOfParameters(interaction);

				const autocompleteChoicesResolvable = await parameter.autocomplete({
					enteredValue,
					user,
					enteredValueByParameter,
				});

				let choices = toAutocompleteChoices(autocompleteChoicesResolvable);

				if (parameter.isAutocompleteFiltered !== false)
					choices = filterAutocompleteByEnteredValue(choices, enteredValue);

				choices = limitAutocompleteChoices(choices);
				await interaction.respond(choices);
			}
		}
		await this.autocomplete(interaction);
	}
}
