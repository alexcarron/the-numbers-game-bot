# src/utilities/types/

TypeScript type utilities, runtime type guards, and Discord-specific type aliases. No runtime logic beyond type guards.

**Files:**

| File | Exports | Description |
|---|---|---|
| `generic-types.ts` | Many type utilities | General-purpose TypeScript mapped types and helpers: `WithOptional`, `WithRequired`, `Override`, `Without`, `DeepReadonly`, `Expand`, `UndefinedAsOptional`, `WithAtLeastOneProperty`, `ElementOfArray`, `AnyFunction`, `ToTypeName`, and more. |
| `casing-types.ts` | `ToCamelCase<S>` | Compile-time type-level string transform: converts a kebab-case string literal type to camelCase. Used by `Parameter` to infer the camelCase parameter name from a kebab-case `name` string. |
| `discord-types.ts` | `MessageContentResolvable` | `string \| MessageCreateOptions` - the union type accepted wherever a reply can be either plain text or a full message options object. |
| `type-guards.ts` | `isString`, `isNumber`, `isBoolean`, `isArray`, `isStrings`, `isObject`, `isNull`, `isUndefined`, `isDefined`, `isNullable`, `isNotNullable`, `isFunction`, `isError`, `isStringToStringRecord`, `hasProperty`, `throwIfNot`, `throwIfThisIsNot`, and more | Runtime type-narrowing functions. All follow the `(value: unknown) => value is T` pattern so they work inside `if` blocks and `.filter()` calls. `throwIfNot` wraps any guard into an assertion function. |
| `global.d.ts` | Global declarations | Augments the Node.js `global` namespace with `client`, `botStatus`, `commands`, and `cooldowns` so they are typed throughout the codebase without imports. |

**What belongs here:** types and type guards with no business logic. If a type is only used in one file, keep it there. Move it here when it's referenced across multiple unrelated modules.
