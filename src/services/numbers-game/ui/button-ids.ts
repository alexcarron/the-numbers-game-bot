export const ButtonIds = {
	join:               (guildId: string) => `ng_join_${guildId}`,
	optOut:             (guildId: string) => `ng_opt-out_${guildId}`,
	toggleNSFW:         (guildId: string) => `ng_toggle-nsfw_${guildId}`,
	addPlayer:          (guildId: string) => `ng_add-player_${guildId}`,
	removePlayer:       (guildId: string) => `ng_remove-player_${guildId}`,
	startGame:          (guildId: string) => `ng_start_${guildId}`,
	rollQuestion:       (guildId: string) => `ng_roll_${guildId}`,
	pickNumber:         (guildId: string) => `ng_pick-number_${guildId}`,
	skipTurn:           (guildId: string) => `ng_skip_${guildId}`,
	nextPlayer:         (guildId: string) => `ng_next_${guildId}`,
	endGame:            (guildId: string) => `ng_end_${guildId}`,
	addPlayerSelect:    (guildId: string) => `ng_add-select_${guildId}`,
	removePlayerSelect: (guildId: string) => `ng_remove-select_${guildId}`,
} as const;

export type ParsedButtonId = { action: string; guildId: string };

export function parseButtonId(customId: string): ParsedButtonId | null {
	if (!customId.startsWith("ng_")) return null;
	const withoutPrefix = customId.slice(3);
	const underscoreIndex = withoutPrefix.indexOf("_");
	if (underscoreIndex === -1) return null;
	return {
		action: withoutPrefix.slice(0, underscoreIndex),
		guildId: withoutPrefix.slice(underscoreIndex + 1),
	};
}
