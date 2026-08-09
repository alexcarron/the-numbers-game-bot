# src/services/

Self-contained feature modules. Each subdirectory is one service - it owns its own logic, types, and data access.

**Current services:**

| Directory | Purpose |
|---|---|
| `numbers-game/` | The Numbers Game: lobby, turn flow, question pool, session state, and the message builders under `ui/`. |
| `command-creation/` | Builder classes for defining slash commands and their parameters. Used by every command in `commands/`. |

**Where new services go:**
Add a new directory here when you need a feature that has its own state, external API calls, or logic that would otherwise clutter a command file. Examples: a points system, a scheduling service, a third-party integration.

A service directory typically contains:
- A main module file (e.g. `my-service.ts`) with the core logic
- Supporting types, utils, or constants specific to that service
- No direct Discord event handling - expose functions that commands or event listeners call

**What belongs here:** reusable, testable feature logic. Raw Discord event handling belongs in `event-listeners/`. Generic utilities belong in `utilities/`.
