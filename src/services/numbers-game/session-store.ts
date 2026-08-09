export type Player = {
	id: string;
	displayName: string;
};

export type GamePhase = "lobby" | "turn-start" | "question-shown";

export type GameSession = {
	guildId: string;
	channelId: string;
	lobbyMessageId: string | null;
	turnMessageId: string | null;
	questionMessageId: string | null;
	players: Player[];
	currentPlayerIndex: number;
	usedQuestionIds: Set<number>;
	currentQuestionId: number | null;
	gamePhase: GamePhase;
	isNSFWAllowed: boolean;
	questionIndexMap: Map<number, number>;
};

const activeSessions = new Map<string, GameSession>();

export function getSession(guildId: string): GameSession | undefined {
	return activeSessions.get(guildId);
}

export function setSession(session: GameSession): void {
	activeSessions.set(session.guildId, session);
}

export function deleteSession(guildId: string): void {
	activeSessions.delete(guildId);
}

export function hasSession(guildId: string): boolean {
	return activeSessions.has(guildId);
}

export function createNewSession(guildId: string, channelId: string): GameSession {
	return {
		guildId,
		channelId,
		lobbyMessageId: null,
		turnMessageId: null,
		questionMessageId: null,
		players: [],
		currentPlayerIndex: 0,
		usedQuestionIds: new Set(),
		currentQuestionId: null,
		gamePhase: "lobby",
		isNSFWAllowed: false,
		questionIndexMap: new Map(),
	};
}

export function removePlayerFromSession(session: GameSession, playerId: string): boolean {
	const index = session.players.findIndex(p => p.id === playerId);
	if (index === -1) return false;

	session.players.splice(index, 1);

	if (session.players.length === 0) {
		session.currentPlayerIndex = 0;
	} else if (index < session.currentPlayerIndex) {
		session.currentPlayerIndex--;
	} else if (index === session.currentPlayerIndex && session.currentPlayerIndex >= session.players.length) {
		session.currentPlayerIndex = 0;
	}

	return true;
}
