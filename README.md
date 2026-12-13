# MindMate

A self-care web app for tracking moods, building habits, and finding crisis support.

**Live: https://mindmap-prod.vercel.app**

> MindMate is not medical advice or a substitute for professional care. If you are in crisis, find a helpline at [findahelpline.com](https://findahelpline.com) or call your local emergency number.

![Mood tracker with a chart of daily moods](docs/mood-tracker.png)

<p>
  <img src="docs/phone-habits.png" width="260" alt="Habits on a phone">
  <img src="docs/phone-emergency.png" width="260" alt="Crisis helplines on a phone">
</p>

## What it does

- **Mood tracker:** log a mood with notes, and see a chart over 7, 30 or 90 days.
- **Breathing exercise:** a full-screen orb to breathe along with, from the home page.
- **Habits:** tick off daily habits, keep streaks, and see which habits go along with better moods.
- **Chat:** supportive replies, prepared in advance. It is not connected to an AI model yet.
- **Crisis support:** helplines for Australia, Canada, India, Ireland, New Zealand, the UK and the US, and a worldwide finder elsewhere. The chat shows them when a message mentions suicide or self-harm. No account needed.
- **Privacy:** each account can reach only its own records. People can delete single entries, clear the chat, and download or delete everything, and nothing tracks them.

The Support page is a labelled preview. Group rooms won't open until there are people to moderate them.

## Built with

React, TypeScript and Vite, with [Supabase](https://supabase.com) for accounts and data, hosted on Vercel.

## Run it

You need Node 26. Everything is in the `project` folder.

```sh
cd project
npm ci
npm run dev
```

**This uses the live database.** To work on a local copy instead, install Docker, run `npx supabase start`, and put the address and publishable key it prints in `project/.env.local`:

```sh
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_PUBLISHABLE_KEY=...
```

## Test it

| Command | Checks |
| --- | --- |
| `npm test` | The app and the database's privacy rules. Needs no network. |
| `npm run typecheck` and `npm run lint` | The code itself |
| `npm run test:e2e` | Whole journeys in a browser, from sign-up to deleting the account. Needs the local Supabase above, its address and key as `SUPABASE_URL` and `SUPABASE_KEY`, and `npx playwright install chromium`. |

GitHub runs all of these on every pull request.

## Release it

Merging to `main` updates the live site. Database changes are separate: apply new files in `project/supabase/migrations` to the live project before merging code that needs them.

**When the app breaks** for someone, the `app_errors` table counts it: the type of error, the page, the place in the code and the release. Look at it in the Supabase dashboard. It never holds anything people wrote.

## Change it with care

- `src/lib/helplines.ts`: check every number against an official source, and recheck them all from time to time.
- `src/lib/crisis.ts`: the words that bring up helplines. Showing them too often is fine. Missing someone is not. English only for now.
- `src/pages/Privacy.tsx`: must always match what the app really does. Update it, and the date in `src/lib/policy.ts`, whenever what is stored or shared changes.
- Never log or report what people write.

Ideas and fixes are welcome as issues or pull requests.
