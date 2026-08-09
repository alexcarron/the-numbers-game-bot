# src/utilities/constants/

Shared constants and type aliases used across the Discord layer.

**Files:**

| File | Exports | Description |
|---|---|---|
| `discord-interface.constants.ts` | `EMPTY`, `EMPTY_LINE`, `DiscordSelectMenuOption`, `InteractionWithModalSupport` | `EMPTY` / `EMPTY_LINE` are the invisible character string used to create blank lines in Discord messages. `DiscordSelectMenuOption` is the shape for a select menu option object. `InteractionWithModalSupport` is a union type of all interaction types that can trigger a modal. |
| `discord-permission.constants.ts` | `DiscordPermissionName`, `PERMISSION_NAMES`, `PermissionNames` | `PermissionNames` is a frozen record mapping every Discord permission flag name to itself (e.g. `PermissionNames.Administrator`). Useful for autocomplete and permission lookups without string literals. |

**What belongs here:** values or types that are referenced in multiple unrelated modules. Single-use constants should stay in the file that uses them.
