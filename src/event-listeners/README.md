# src/event-listeners/

Wires Discord client events to handler functions and contains the per-event handler logic. Each file corresponds to one Discord event.

**Files:**

| File | Event / Role |
|---|---|
| `event-listener-setup.ts` | **Main entry point.** Calls `setupEventListeners(client)`, which attaches all `client.on(...)` listeners. Also exports the `eventHandlers` object for programmatic handler registration (buttons, menus). |
| `on-slash-command-executed.ts` | Routes `InteractionCreate` → slash commands. Runs all guards in order: sleep, DM, dev-only, permissions, server, channel, category, role, cooldown - then calls `command.handleExecution()`. |
| `on-slash-command-autocomplete.ts` | Routes autocomplete interactions to the matching `SlashCommand`'s `handleAutocomplete()`. |
| `on-button-pressed.ts` | Exports `doOnButtonPressed(id, handler)` to register a handler for a specific button ID, and `isButtonPressedEvent()` type guard. Handlers are dispatched via `eventHandlers.onButtonPressed`. |
| `on-menu-option-selected.ts` | Same pattern as `on-button-pressed.ts` but for `StringSelectMenu` interactions. |
| `on-normal-message-sent.ts` | Fires for every non-DM message. Stub - add server-side message handling here. |
| `on-dm-received.ts` | Fires for every DM message. Stub - add DM handling here. |
| `on-user-joins-server.ts` | Fires when a new member joins the guild. Stub - add welcome logic here. |
| `on-message-deleted.ts` | Fires when a message is deleted. Stub - add audit/cleanup logic here. |

**Extensibility pattern:**
- For button/menu events, call `eventHandlers.onButtonPressed.addHandler(fn)` to add a catch-all handler, or `addHandlerForID(id, fn)` for a specific component ID.
- The `DiscordButton`, `DiscordButtons`, and `DiscordSelectMenu` classes in `utilities/discord-interfaces/` call `doOnButtonPressed` / `doOnMenuOptionSelected` automatically when their components are built - you rarely need to touch this directory for normal UI work.

**What belongs here:** Discord event wiring and lightweight routing/guard logic. Business logic belongs in `services/`.
