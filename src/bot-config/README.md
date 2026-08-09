# src/bot-config/

Handles everything that must happen before the bot starts responding to events: reading environment variables, creating and logging in the Discord client, loading commands, and running the `ClientReady` hook.

**Files:**

| File | What it does |
|---|---|
| `env-config.ts` | Reads and validates env vars (`DISCORD_TOKEN`, `CLIENT_ID`, `GUILD_ID`, `DEVELOPER_IDS`). Exports typed constants. Throws on startup if a required var is missing. |
| `env-utils.ts` | Exports `chooseByEnv()` - returns different values depending on whether the bot is in dev or production mode. |
| `bot-status.ts` | Defines the `BotStatus` type and `initialBotStatus` object. Stored on `global.botStatus` at runtime. Tracks `isOn`, `isSleep`, `isInDevelopmentMode`, and `testUsersAndDevelopers`. |
| `setup-client.ts` | Creates the Discord `Client` with default intents/partials, logs it in, and initialises `global.client`, `global.commands`, and `global.cooldowns`. |
| `setup-commands.ts` | Scans the `commands/` directory recursively, loads every exported `SlashCommand`, and optionally deploys them to Discord via the REST API. Exports `setupCommands`, `deployCommands`, and `setupAndDeployCommands`. |
| `on-ready.ts` | Called once when the Discord client emits `ClientReady`. Sets `botStatus.isOn = true`. Put service initialisation calls here (see inline comment for the pattern). |

**What belongs here:** only startup/bootstrap logic. No command logic, no event handling, no reusable utilities.

**What does NOT belong here:** feature services, utility helpers, or anything that runs after startup.
