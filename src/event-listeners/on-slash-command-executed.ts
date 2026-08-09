import { ChatInputCommandInteraction, PermissionsBitField } from "discord.js";
import { logError, logWarning } from "../utilities/logging-utils";
import { replyToInteraction } from "../utilities/discord-action-utils";

export async function onSlashCommandExecuted(interaction: ChatInputCommandInteraction): Promise<void> {
	const command = global.commands.get(interaction.commandName);
	if (!command) return;

	const { botStatus } = global;

	// Sleep guard: bot is in sleep mode and not responding to commands
	if (botStatus.isSleep) {
		await replyToInteraction(interaction, "The bot is currently in sleep mode.");
		return;
	}

	// DM guard
	if (!command.allowsDMs && !interaction.inGuild()) {
		await replyToInteraction(interaction, "This command can only be used in a server.");
		return;
	}

	// Dev-only guard
	if (command.isInDevelopment && !command.isInUserTesting) {
		const isDeveloper = botStatus.testUsersAndDevelopers.includes(interaction.user.id);
		if (!isDeveloper) {
			await replyToInteraction(interaction, "This command is currently in development and can only be used by developers.");
			return;
		}
	}

	// Discord permission guard
	if (command.required_permissions && command.required_permissions.length > 0 && interaction.inGuild()) {
		const memberPermissions = interaction.memberPermissions;
		if (memberPermissions) {
			const hasPermissions = command.required_permissions.every(permission =>
				memberPermissions.has(permission)
			);
			if (!hasPermissions) {
				await replyToInteraction(interaction, "You do not have the required permissions to use this command.");
				return;
			}
		}
	}

	// Server guard
	if (command.required_servers && command.required_servers.length > 0) {
		const guildId = interaction.guildId;
		if (!guildId || !command.required_servers.includes(guildId)) {
			await replyToInteraction(interaction, "This command is not available in this server.");
			return;
		}
	}

	// Channel guard
	if (command.required_channels && command.required_channels.length > 0) {
		const channelId = interaction.channelId;
		if (!channelId || !command.required_channels.includes(channelId)) {
			await replyToInteraction(interaction, "This command cannot be used in this channel.");
			return;
		}
	}

	// Category guard
	if (command.required_categories && command.required_categories.length > 0 && interaction.inGuild()) {
		const channel = interaction.channel;
		// @ts-ignore
		const parentId = channel?.parentId;
		if (!parentId || !command.required_categories.includes(parentId)) {
			await replyToInteraction(interaction, "This command cannot be used in this channel category.");
			return;
		}
	}

	// Role guard
	if (command.required_roles && command.required_roles.length > 0 && interaction.inGuild()) {
		const member = interaction.member;
		const memberRoles = member?.roles;
		if (!memberRoles) {
			await replyToInteraction(interaction, "Unable to verify your roles.");
			return;
		}

		const memberRoleIds = Array.isArray(memberRoles)
			? memberRoles
			: memberRoles.cache.map((r: any) => r.id);

		const requiredRoles = command.required_roles;
		const hasRole = Array.isArray(requiredRoles[0])
			? (requiredRoles as string[][]).some(roleGroup =>
				roleGroup.every(roleId => memberRoleIds.includes(roleId))
			)
			: (requiredRoles as string[]).some(roleId => memberRoleIds.includes(roleId));

		if (!hasRole) {
			await replyToInteraction(interaction, "You do not have the required roles to use this command.");
			return;
		}
	}

	// Cooldown guard
	if (command.cooldown > 0) {
		const cooldowns = global.cooldowns;
		if (!cooldowns.has(interaction.user.id)) {
			cooldowns.set(interaction.user.id, new (require('discord.js').Collection)());
		}

		const userCooldowns = cooldowns.get(interaction.user.id)!;
		const now = Date.now();
		const cooldownAmount = command.cooldown * 1000;

		if (userCooldowns.has(command.name)) {
			const expirationTime = userCooldowns.get(command.name)! + cooldownAmount;
			if (now < expirationTime) {
				const timeLeft = (expirationTime - now) / 1000;
				await replyToInteraction(
					interaction,
					`Please wait ${timeLeft.toFixed(1)} more seconds before using \`/${command.name}\` again.`
				);
				return;
			}
		}

		userCooldowns.set(command.name, now);
		setTimeout(() => userCooldowns.delete(command.name), cooldownAmount);
	}

	// Execute
	try {
		await command.handleExecution(interaction);
	} catch (error) {
		if (error instanceof Error) {
			logError(`Error executing command /${command.name}`, error);
		} else {
			logWarning(`Unknown error executing command /${command.name}: ${String(error)}`);
		}

		const errorMessage = "An error occurred while running this command.";
		try {
			if (interaction.replied || interaction.deferred) {
				await interaction.followUp({ content: errorMessage, ephemeral: true });
			} else {
				await interaction.reply({ content: errorMessage, ephemeral: true });
			}
		} catch {
			// interaction expired
		}
	}
}
