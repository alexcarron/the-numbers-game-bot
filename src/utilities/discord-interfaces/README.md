# src/utilities/discord-interfaces/

High-level classes for building interactive Discord UI components (buttons, select menus, modals). These wrap Discord.js builders and wire up event handlers automatically.

**Files:**

| File | Exports | Description |
|---|---|---|
| `discord-interface.ts` | `abstract class DiscordInterface` | Base class for all interface components. Provides `sendIn(channel)`, `setIn(channel)` (replace existing), `setNewMessageIn(channel)` (clear then send), `regenerate()`, and `delete()`. Subclasses implement `getComponents()` and `getMessageContents()`. |
| `discord-button.ts` | `class DiscordButton`, `DiscordButtonDefinition` | A single button with prompt text. Registers its `onButtonPressed` handler automatically when `getComponents()` is called. |
| `discord-buttons.ts` | `class DiscordButtons` | A group of buttons in one action row. Each button definition includes `id`, `label`, `style`, and `onButtonPressed`. |
| `discord-select-menu.ts` | `class DiscordSelectMenu` | A string select menu with automatic pagination (25 options per page, Previous/Next buttons). Pass `options` as `string[]` or `{ label, value }[]`. Registers its `onOptionSelected` handler automatically. |
| `discord-interface-utils.ts` | `showModalWithTextInputs()`, `confirmInteraction()` | `showModalWithTextInputs` shows a Discord modal with one or more text inputs and awaits submission, calling `onModalSubmitted` with typed values. `confirmInteraction` shows a confirm/cancel button prompt over an existing interaction. |

**Typical usage:**
```ts
const menu = new DiscordSelectMenu({
  promptText: "Pick an option:",
  menuID: "my-menu",
  options: ["Option A", "Option B"],
  onOptionSelected: async (interaction) => {
    await interaction.reply(`You picked: ${interaction.values[0]}`);
  },
});
await menu.sendIn(channel);
```

**What belongs here:** reusable Discord UI component wrappers. One-off message formatting belongs in the command or service that uses it.
