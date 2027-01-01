# Anothen

**Anothen: New Creation in Christ.** *Born from above.* (John 3:3)

A discipleship app that walks a believer from their first yes to Jesus to making disciples themselves:
5 stages (The Garden, The Vineyard, The Ridge, The Summit, The Beacon), 25 lessons, 6 steps per lesson:
watch and read (video plus the teaching passages written out), memory verse with fill-in-the-blanks,
quiz, journal, prayer and challenge.

One codebase for **web, iOS and Android**, built with [Expo](https://expo.dev) (SDK 58, Expo Router) and
[Supabase](https://supabase.com) for accounts, progress sync, rooms and the testimony wall.

## Run it

```bash
npm install
npx expo start          # press w for web, or scan the QR code with Expo Go
```

With no `.env`, the app runs in **on this device** mode: no accounts, progress saved locally, and the
rooms and testimony wall show sample content. That's enough to click through everything.

## Switch on accounts (Supabase)

Use your **personal** Supabase account (not a work one).

1. Create a project called `anothen` at supabase.com (free tier is fine).
2. Open **SQL Editor** and run each file in `supabase/migrations/` in order (oldest first).
   (Or with the Supabase CLI: `supabase link` then `supabase db push`.)
3. Copy `.env.example` to `.env` and fill in `EXPO_PUBLIC_SUPABASE_URL` and
   `EXPO_PUBLIC_SUPABASE_ANON_KEY` from **Project Settings → API**.
4. Restart `npx expo start`.

What the database holds: profiles (onboarding answers), lesson progress, My Story journal entries,
stage rooms with live chat, and the testimony wall with "Praise God" reactions. Row level security
keeps each person's progress and journal private, and a room only opens once you reach its stage
(the Summit circle opens after Summit Story).

The community area (rooms and testimony wall) is hidden for now: `COMMUNITY_ON` in `src/lib/community.ts`.

## Daily 60-second moment

Today opens with a short moment: one verse, a one-line prayer and one question, drawn from the
person's current stage (12 per stage, a new one each day). Doing it counts toward the grace streak.
Scripture text is the Berean Standard Bible (public domain). `npm run bible` downloads bsb.txt to /tmp, then
`npm run build-passages` writes the lesson passages and memory verses (src/content/passages.json) and
`npm run build-moments` refreshes the daily moments. To switch translations later, point both scripts at
another verse file in the same layout.

The logo masters (SVG) and the script that draws them are in assets/brand.

## Discipleship partner

Each person can invite one friend or mentor (Me → Discipleship partner). The partner enters a 6-letter
code and then sees the person's progress, never their journal or moment answers. Partners get a card
on Today when someone needs a nudge (3+ days away), seems stuck (10+ days on one lesson) or just
finished a lesson, with one-tap encouragements. A mentor can walk with several people.

## Church groups

A pastor gets one link and QR code for their church (`/church/CODE`). Whoever opens it can choose to join,
and the pastor's page (Me → Your church group) lists members' names and how many have joined. It never shows
lessons, progress or email addresses: the app has no direct access to the two tables, only to the functions in
`supabase/migrations/20270101190000_church_groups.sql`.

Groups are set up by hand in the Supabase SQL editor, once the pastor has an Anothen account:

```sql
select start_church_group('pastor@example.com', 'Church name');
```

Running it again with a new name renames the group and keeps the same link.

## Lesson videos (Cloudflare Stream)

Lesson videos are vertical 9:16. Until a video is uploaded, each lesson shows a placeholder card.

1. Upload a video to Cloudflare Stream and copy its video id.
2. Paste it next to the lesson in `src/content/videos.ts`.
3. Set `EXPO_PUBLIC_CF_STREAM_CUSTOMER_CODE` in `.env` (the `xxxx` in `customer-xxxx.cloudflarestream.com`).

## Deleting an account, privacy and support

Me → Account → Delete account opens `/delete-account` (also usable on the web), which calls the
`delete_my_account()` database function and then clears the device. New tables that hold personal
data must reference `auth.users` with `on delete cascade` so they are covered. The privacy policy and
support pages live on anothen.app (`landing/` on `main`); their links are in `src/lib/links.ts`. Update
the privacy policy whenever the app starts storing or sharing something new.

## Editing lesson content

All lesson text lives in `src/content/lessons.json`, generated from the Anothen lesson guide.
After editing the guide, export it as plain text to `tools/lesson-guide.txt` and run:

```bash
npm run import-guide
```

The importer checks that every lesson has 7 quiz questions, a prayer, a memory verse and 3 challenges.
Scripture quotations are from the Berean Standard Bible (BSB), public domain.

## Deploy the web app (Vercel)

`vercel.json` is ready: import the repo in Vercel, add the same `EXPO_PUBLIC_…` environment variables,
and deploy. Point `anothen.app` at it once the domain is bought.

## Phone apps

Build and submit with EAS when ready for the stores:
`npx eas-cli@latest build --platform ios` / `--platform android`
(needs an Apple Developer account, $99/yr, and a Google Play account, $25 once).

## Project layout

```
src/app/            screens (Expo Router)
  welcome, signup, quiz, path    onboarding
  (tabs)/today, journey, community, me
  lesson/[id]       the 7-step lesson
  room/[id]         stage chat room
src/content/        lessons.json, onboarding questions, video ids
src/lib/            store (progress + sync), supabase client, community data, theme
supabase/migrations database schema
tools/              lesson guide importer
```

## Checks

```bash
npm run typecheck
npx expo lint
npm run build:web
```

## Phone preview

The `app-preview` branch combines the open app PRs and deploys to the Vercel project
`anothen-app` (team Anothen) at anothen-app.vercel.app, and at app.anothen.app once DNS is set.
It runs in "on this device" mode with sample data, so no accounts are needed.
