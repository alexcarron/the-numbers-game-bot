# Numbers Game Bot

A Discord bot for playing the Numbers Game, a turn-based icebreaker where players take turns answering questions pulled from a big shared question bank. It is built for hanging out in a voice channel with friends and slowly getting to know each other, one question at a time.

## How to play

1. Run `/numbers-game` in a channel. The bot posts a lobby message.
2. Players join. Anyone already in your voice channel is added automatically, and others can tap **Join**, get added with the player picker, or opt out.
3. Optionally flip on **NSFW** if the group wants the spicier questions in the pool.
4. Hit **Start**. The bot goes around the group one player at a time.
5. On your turn you either roll a **Random Question** or **Pick a Number** and answer whatever comes up. Then pass to the next player.
6. Questions already asked this round never repeat. **End Game** closes the session and shows how many questions the group got through.

Only the player whose turn it is can roll, pick, or skip, so nobody can hijack someone else's turn.

## Setup

You need Node 18 or newer and a Discord application with a bot token. Create one at the [Discord Developer Portal](https://discord.com/developers/applications).

1. Install dependencies.

   ```bash
   npm install
   ```

2. Copy the env template and fill it in.

   ```bash
   cp .env.example .env
   ```

   Set `DISCORD_TOKEN`, `CLIENT_ID`, and `GUILD_ID` (your test server). `DEVELOPER_IDS` is optional and only matters for dev-only commands.

3. Register the slash command and start the bot.

   ```bash
   # Local development: register /numbers-game to your dev server and run with auto-reload
   npm run dev:deploy

   # After the command is registered, you can just run the bot
   npm run dev
   ```

For production, compile first, register the command globally, then start.

```bash
npm run compile
npm run build
npm start
```

Global command registration can take up to an hour to show up in Discord. Guild registration (the dev flow above) is instant, which is why it is the one to use while iterating.

## How it works

A game session lives entirely in memory, one per server (`src/services/numbers-game/session-store.ts`). There is no database. If the bot restarts, active games are gone, which is fine for a party game.

The question bank is `data/questions.json`. Each entry has an id, the question text, and one or more categories like `personal-info`, `lifestyle`, or `relationships`. Questions tagged `nsfw` only appear when a game turns the NSFW toggle on.

When a game starts, every question valid for that session is given a stable display number from 1 to N, so "Pick a Number" always lines up with what players see for the whole round (`src/services/numbers-game/question-pool.ts`).

## AI Disclosure

This project was developed with the help of Claude Code via the CLI tool.
