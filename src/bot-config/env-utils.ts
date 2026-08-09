/**
 * Returns a value based on whether the bot is in development mode.
 * Reads from global.botStatus, so call this only after setupClient() has run.
 */
export function chooseByEnv<T>({ development, production }: { development: T; production: T }): T {
	return global.botStatus?.isInDevelopmentMode ? development : production;
}
