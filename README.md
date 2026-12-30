# Lockin

## Live friend Duel setup

The live Duel uses Supabase RPC functions. The website uses only the Supabase publishable key; never put a secret key in browser code.

1. In Supabase, open **SQL Editor → New query**.
2. Copy and run the complete SQL in [supabase/lockin-duel.sql](supabase/lockin-duel.sql).
3. After any SQL updates, run the complete latest SQL file again in Supabase SQL Editor. It uses `create or replace` and `if not exists` for safe reapplication. The latest file also creates the account backup table with per-user row-level security.\n4. In Supabase → Authentication → Providers, make sure Email is enabled. In Authentication → URL Configuration, add `https://pluvv.github.io/lockin/` as the site URL / allowed redirect URL if your project requires it.\n5. Open **Profile & settings → Your Lockin account**, request an email code, verify it, then use **Sync now**. Use the same email on another device to restore the same account data.
4. Reload the Lockin site and open **Friend duel**.
5. Choose **Create invite link** and send it to your friend. They open it and click **Join room**.
6. Both devices publish their current score and refresh the room every five seconds. Daily friend ratings and feedback are stored in Supabase and are visible to both room members.

Invite links act as bearer invitations: anyone who receives the link can join. Scores are self-reported from each browser, suitable for friendly accountability rather than high-stakes competition. Each device stores its own membership token locally.

## Existing features

Daily planner, completion tracking, XP, 30-day challenge, reflections, daily learning, beginner chess, PDF Book Lab and 66-day habit tracker. Planner/profile data remain local by default. Email-code accounts can back up and sync the Lockin app data through a row protected by Supabase RLS; use the same account on each device. Planner photos are not included in cloud sync and remain local to the device. The live Duel shares display name and score/task counts with room members.

## Deploy

GitHub Pages uses the repository's existing workflow. Enable GitHub Pages in Settings → Pages and choose GitHub Actions as the source.
