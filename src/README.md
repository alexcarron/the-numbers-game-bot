# src/

The entire application source code lives here. Nothing outside this directory (and root config files) is part of the bot.

**Entry points:**
- `index.ts` - starts the bot. Parses CLI flags (`--deploy`, `--guild`, `--dev`), wires up the client, loads commands, and attaches event listeners.
- `build.ts` - standalone deploy-only entry point. Connects the client, deploys slash commands to Discord, then exits.

**Subdirectories at a glance:**

| Directory | Purpose |
|---|---|
| `bot-config/` | Client setup, env vars, bot state, startup hook |
| `commands/` | One file per slash command |
| `event-listeners/` | Discord event wiring and per-event handler logic |
| `services/numbers-game/` | The Numbers Game feature: lobby, turn flow, question pool, and UI |
| `services/command-creation/` | `SlashCommand` and `Parameter` builder classes |
| `utilities/` | Pure helpers: logging, string ops, Discord actions, types, and more |

**Where to add things:**
- New slash command → `commands/`
- New Discord event handler → `event-listeners/`
- New reusable service or feature module → `services/`
- New shared helper function → `utilities/`
- Bot startup logic (e.g. initializing a service on ready) → `bot-config/on-ready.ts`
