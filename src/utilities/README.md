# src/utilities/

Pure, reusable helper modules. Nothing here is Discord-bot-specific in concept - these are general-purpose building blocks plus a thin Discord action/fetch layer.

**Subdirectories:**

| Directory | What's inside |
|---|---|
| `constants/` | Shared Discord-related constants and type aliases (e.g. empty string sentinel, permission name map) |
| `debug/` | Development-only utilities for detecting problems at runtime (e.g. rapid repeated calls) |
| `discord-interfaces/` | High-level classes for building interactive Discord UI components (buttons, select menus, modals) |
| `types/` | TypeScript type utilities, type guards, and Discord-specific type aliases |

**Flat utility files:**

| File | What it provides |
|---|---|
| `logging-utils.ts` | `logInfo`, `logWarning`, `logError`, `logSuccess`, `logDebug`, `logSetup` (animated in-place progress lines), `logWithColor`, `logWithColors` |
| `discord-action-utils.ts` | `replyToInteraction`, `editReplyToInteraction`, `deferInteraction`, `setChannelMessage`, `deleteAllMessagesInChannel`, and other write-side Discord helpers |
| `discord-fetch-utils.ts` | Read-side Discord helpers: fetching channels, messages, members, roles, etc. |
| `error-utils.ts` | `attempt()` fluent error handler, `InvalidArgumentError`, `throwIfNotError`, custom error classes |
| `string-manipulation-utils.ts` | `truncateText`, `toCamelFromKebabCase`, `toTitleCase`, `findStringsContaining`, and other string transforms |
| `string-casing-utils.ts` | Case conversion functions (camel, snake, kebab, pascal, title) |
| `string-checks-utils.ts` | Predicate helpers: `isEmpty`, `isBlank`, `startsWithCapital`, etc. |
| `string-table-utils.ts` | ASCII table builder for formatting data in code blocks |
| `data-structure-utils.ts` | `mapToObject`, array grouping, set operations, and other collection helpers |
| `date-time-utils.ts` | Date formatting, duration calculation, and time comparison helpers |
| `random-utils.ts` | `getRandomUUID`, random integer/element pickers |
| `enum-utils.ts` | Helpers for working with TypeScript enums at runtime |
| `optional-utils.ts` | `Optional<T>` type and helpers for safe nullable operations |
| `loop-utils.ts` | `setIntervalAsync` and other async loop utilities |
| `runtime-types-utils.ts` | Runtime type introspection helpers |

**What belongs here:** generic, bot-agnostic helpers. Anything that requires knowledge of a specific command or service should live closer to that feature instead.
