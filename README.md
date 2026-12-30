# Lockin

Lockin is a productivity and accountability app with a daily planner, habit challenges, learning tools and a live two-player Friend Duel.

## Account backup and cross-device sync

The optional account feature uses Supabase email one-time codes. It backs up planner tasks, profile, reflections, 30-day habit data and the 66-day tracker. Planner photos are deliberately kept on the device and are not uploaded.

1. Open the Supabase project **SQL Editor → New query**.
2. Copy and run the complete, latest [Supabase setup SQL](supabase/lockin-duel.sql). Re-run the whole file after updates; its table and function setup is designed to be reapplied.
3. In Supabase **Authentication → Providers**, make sure Email is enabled. In **Authentication → URL Configuration**, set the site URL to `https://pluvv.github.io/lockin/` and allow that URL if your project requires it.
4. Open Lockin → **Profile & settings → Your Lockin account**.
5. Enter your email, request a sign-in code, then enter the code from your inbox.
6. On a device with existing local progress and an existing cloud backup, choose **Restore cloud copy** or **Back up this device** before syncing. Use the same email on other devices.

The personal data table has row-level security policies that restrict each authenticated account to its own row. The browser uses only the Supabase publishable key; never put a Supabase secret or service-role key in client code.

## Daily learning\n\nDaily Learning requests random English Wikipedia article summaries, filters out previously seen article IDs on the current browser, and links each discovery to its source article. It retains a rolling local history of up to 10,000 article IDs and a cumulative discovery count. If the network or Wikimedia API is unavailable, the app falls back to its curated local facts. Wikipedia content is third-party material and may be edited; check the linked source for context.\n\n## Chess course\n\nThe Chess corner contains 100 selectable levels. Each level loads a legal position from a historical game and asks you to play the next recorded move. Progress is saved with your Lockin app data. Game scores are sourced from the CC0 Fischer PGN collection; the bundled chess.js v0.10.3 rules engine retains its upstream BSD-2-Clause license header. See `CHESS-CREDITS.txt`.\n\n## Live Friend Duel setup

1. Run the same complete SQL file above; it also creates the live Duel RPC functions and shared daily-rating table.
2. Reload Lockin and open **Friend duel**.
3. Choose **Create invite link** and send it to your friend. They open the link and join the room.
4. Both devices publish their current score and refresh the room every five seconds. Daily friend ratings and feedback are stored in Supabase and visible to both room members.

Invite links act as bearer invitations: anyone who receives the link can attempt to join while a player slot is open. Scores are self-reported and intended for friendly accountability, not high-stakes competition. Each device stores its membership token locally.

## Features and data boundaries

- Daily planner, task completion, XP and reflections.
- 30-day commitment and 66-day habit tracker.
- Live two-player Friend Duel with daily shared ratings.
- Snapshot Battle Royale, a live daily learning feed backed by Wikipedia's large article catalogue, with source links and a local curated fallback, a 100-level legal chess course built from famous game positions, and PDF Book Lab.
- Personal app data can be backed up through an email-code account.
- Planner photos remain local to the browser and are not included in cloud sync.
- PDF text extraction runs in the browser; scanned-image PDFs are not supported by the current Book Lab.

## Deploy

GitHub Pages uses the repository's existing workflow. Enable GitHub Pages in Settings → Pages and choose GitHub Actions as the source.
