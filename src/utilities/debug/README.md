# src/utilities/debug/

Development utilities for catching runtime problems early. Not intended for production feature logic.

**Files:**

| File | Exports | Description |
|---|---|---|
| `rapid-call-detector.ts` | `withRapidCallDetector(fn, options)` | Wraps a function and logs a warning (or calls a custom `onRapidCall` handler) when it is invoked repeatedly within a short time window. Useful for catching infinite loops or accidental event handler double-firing during development. Options: `rapidCallsThreshold` (ms, default 500), `onRapidCall`, `isSameCall`. |

**What belongs here:** diagnostic wrappers and development-time guards. Do not add logging that should run in production - use `logging-utils.ts` for that.
