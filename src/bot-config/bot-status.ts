import { DEVELOPER_IDS } from "./env-config";

export type BotStatus = {
	isOn: boolean;
	isSleep: boolean;
	isInDevelopmentMode: boolean;
	testUsersAndDevelopers: string[];
};

export const initialBotStatus: BotStatus = {
	isOn: false,
	isSleep: false,
	isInDevelopmentMode: false,
	// Populated from DEVELOPER_IDS env var, add comma-separated IDs there
	testUsersAndDevelopers: DEVELOPER_IDS,
};
