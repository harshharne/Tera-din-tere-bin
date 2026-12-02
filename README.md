# 13 din tere bin

A tiny game for two: one card a day for 13 days. You each answer about yourself and guess the other. Answers stay sealed until you've both played, then you open them together.

## How it remembers the days

- **Day 1 is `START_DATE`** (default `2026-12-02`). A new card unlocks every midnight, India time. A missed day stays open, so you can catch up.
- **Answers, guesses, moods and tomorrow's prompts** live in Upstash Redis.
- **Doodles, photos and voice notes** live in a *private* Vercel Blob store. They're only readable through `/api/media` with your secret word.
- Each phone remembers who's holding it plus the secret word, and keeps in-progress answers until you seal them.
- Partner answers are never sent to your phone until you've **both** sealed that day.

## Deploy (about 5 minutes)

1. Push this folder to a GitHub repo, then on vercel.com choose **Add New → Project** and import it.
2. In the project, open **Storage**:
   - **Create → Upstash Redis** (from the Marketplace) and connect it to the project.
   - **Create → Blob**, set access to **Private**, and connect it.
3. In **Settings → Environment Variables**, add:
   - `GAME_KEY`: your shared secret word
   - `START_DATE`: `2026-12-02` (or whatever your day 1 is)
4. Redeploy. Open the URL on both phones, pick who you are, type the word. Add the site to your home screen.

## Run locally

```bash
npm install
GAME_KEY=test npm run dev
```

Without the Redis or Blob env vars, it runs in memory, which is fine for trying it out. Everything resets when you restart.

## Editing content

- `content/days.js`: all 13 days. Day 1 is final; days 2–13 are drafts.
- `content/config.js`: player names.
- Prompt types: `slider`, `pick`, `thisthat`, `open` (guessing), and `doodle`, `photo`, `voice` (you both make one).

## Sound credits

- Sitar samples: FluidR3_GM soundfont by Frank Wen, via [midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts), CC BY 3.0.
- Harmonium samples: [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) by Nicholaus Brosowsky, CC BY 3.0.
