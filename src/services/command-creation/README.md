# src/services/command-creation/

The builder layer for slash commands. Provides the `SlashCommand` class, the `Parameter` class, and autocomplete utilities. Everything in `commands/` depends on this.

**Files:**

| File | Exports | Description |
|---|---|---|
| `slash-command.ts` | `class SlashCommand` | The primary class for defining a slash command. Constructor accepts `name`, `description`, `parameters`, `execute`, and optional guards (`cooldown`, `required_permissions`, `required_roles`, `required_servers`, `required_channels`, `required_categories`, `allowsDMs`, `isInDevelopment`). Calling `getCommand()` builds the Discord `SlashCommandBuilder` payload. `handleExecution()` collects typed parameters and calls `execute()`. |
| `parameter.ts` | `class Parameter`, `ParameterTypes`, `ParamNameToType` | Represents one slash command option. Supports all Discord option types: `string`, `integer`, `number`, `boolean`, `user`, `role`, `channel`, `attachment`, `mentionable`, `subcommand`. `ParamNameToType` infers a typed parameter object from an array of `Parameter` instances - the `execute` callback receives this typed object. |
| `autocomplete-utils.ts` | `toAutocompleteChoices`, `filterAutocompleteByEnteredValue`, `limitAutocompleteChoices`, `getEnteredValueOfParameter`, `getEnteredValueOfParameters`, `isAutocompleteForParameter` | Helpers for building and filtering autocomplete responses. Accepts `string[]`, `Record<string, string>`, or `{ name, value }[]` as choice inputs. Automatically truncates choice names to Discord's 100-character limit. |

**Typical usage:**
```ts
import { SlashCommand } from "../services/command-creation/slash-command";
import { Parameter } from "../services/command-creation/parameter";

export const greet = new SlashCommand({
  name: "greet",
  description: "Greet a user.",
  parameters: [
    new Parameter({ type: "user", name: "target", description: "Who to greet" }),
  ] as const,
  execute(interaction, { target }) {
    return `Hello, ${target.displayName}!`;
  },
});
```

**What belongs here:** command/parameter builder abstractions only. Specific command implementations belong in `commands/`.
