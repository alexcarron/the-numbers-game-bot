# src/commands/

One file per slash command. Each file exports one or more `SlashCommand` instances.

**Commands:**

| File | Command | Description |
|---|---|---|
| `numbers-game.ts` | `/numbers-game` | Starts a Numbers Game session in the current channel. The game logic lives in `services/numbers-game/`. |

**How it works:**
- `setup-commands.ts` scans this directory recursively at startup.
- Any exported value that is an instance of `SlashCommand` is automatically registered.
- Subdirectories are supported - group related commands in a folder (e.g. `commands/admin/`, `commands/games/`).

**To add a new command:**
1. Create a new `.ts` file here (or in a subdirectory).
2. Import `SlashCommand` from `../services/command-creation/slash-command`.
3. Export a `new SlashCommand({ name, description, execute })`.

**Key `SlashCommand` options** (see `services/command-creation/` for full API):
- `parameters` - typed input parameters
- `cooldown` - seconds between uses per user
- `required_permissions` - Discord permission flags required
- `isInDevelopment` - hides the command from non-developers
- `allowsDMs` - whether the command works in DMs

**What belongs here:** command definitions only - name, description, parameters, and the `execute` handler. Heavy logic should live in `services/`.
