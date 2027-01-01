# Lockin

Lockin is a browser-based productivity workspace with a daily planner, habit tracking, PDF study tools and optional friend accountability.

**Live app:** https://pluvv.github.io/lockin/

## Current features

- **Planner:** create, prioritise, complete and delete tasks; attach a compressed photo as local proof/reference.
- **Daily overview:** compact 30-day activity strip and productivity summary.
- **365 days:** a separate GitHub-style contribution view with 365 daily cells, completion count and yearly progress.
- **66-day habit tracker:** independent habit programme with progress history and local import/export.
- **Friend Duel:** optional two-player invite rooms, shared progress and daily ratings. Rooms expire after seven days.
- **Daily learning:** 10 curated science and history facts with visible links to named institutional sources. This is a small starter library, not an exhaustive or independently peer-reviewed reference database.
- **PDF Book Lab:** stores the original PDF privately in browser IndexedDB, supports text-based PDFs up to 1,200 pages / 25 MB, and restores the book and progress after reload. A 4- or 5-page daily plan tracks completed sessions, reading streaks, page progress and recent history. Optional browser notifications can remind you when you reopen Lockin; notifications are not guaranteed while the browser is closed. Scanned-image PDFs are not supported by the current version.

## Data, privacy and account backup

Lockin stores app data in the browser by default. Browser storage can be cleared by the user or browser, so export important data regularly.

Optional email-code accounts use Supabase to back up planner tasks, profile, reflections, habit history and the 66-day tracker. Planner photos are intentionally kept on the device and are not uploaded. Cross-device sync requires the Supabase SQL setup below, a configured Supabase project, custom SMTP email delivery and OTP-enabled email templates.

### Supabase setup

1. Open the Supabase project **SQL Editor → New query**.
2. Copy and run the complete, current [Supabase setup SQL](supabase/lockin-duel.sql).
3. In **Authentication → Providers**, enable Email.
4. In **Authentication → URL Configuration**, set the site URL to `https://pluvv.github.io/lockin/` and allow that URL if required.
5. **Configure email delivery before testing sign-in.** Supabase's built-in SMTP service is for testing and only delivers to addresses belonging to the project's organisation; it is also heavily rate-limited. Configure a custom SMTP provider in **Project Settings → Authentication → SMTP Settings** (for example Resend, Brevo or another SMTP provider). Verify the sender/domain with that provider.
6. In **Authentication → Email Templates**, make sure both **Magic Link / OTP** and **Confirm signup** templates contain `{{ .Token }}` (for example, `<p>Your Lockin sign-in code is {{ .Token }}</p>`). Supabase chooses the Confirm signup template for new or unconfirmed users and the Magic Link / OTP template for confirmed users; leaving either template as a link-only template means the user may not receive a visible six-digit code.
7. In Lockin, open **Profile & settings → Your Lockin account**, request an email code and verify it. Check the project's Auth logs and SMTP provider logs if delivery still fails.
6. If a cloud backup already exists, choose whether to restore it or upload this device's data before syncing.

The personal backup table uses row-level security to restrict each authenticated user to their own row. The browser contains only the Supabase publishable key; never place a Supabase secret or service-role key in client code. Keep a separate export of important data.

### Friend Duel setup

Run the same SQL file to create the room and rating RPC functions. Create a room in **Friend duel** and share the invite link. Treat that link as a bearer invitation: anyone who receives it may try to join while a player slot is available. Each device stores its room token locally. Rooms expire after seven days; there is no paid moderation or service-level guarantee.

## Important limitations

- Lockin is an experimental beta, not a paid commercial service.
- No payment processor, subscriptions, refunds or billing portal are implemented.
- Account deletion from the Supabase Auth identity is not currently available in-app; deleting a cloud backup removes the backup row but does not delete the Auth account.
- Planner photos remain local and are not included in cloud sync.
- Productivity scores and friend ratings are self-reported motivational indicators, not verified performance measurements.
- Daily learning has 10 curated entries and should be expanded and editorially reviewed before commercial use.
- Chess move explanations are heuristic, not Stockfish/engine-verified.
- Full browser/device QA, accessibility audit, penetration testing, legal review and operational support processes are still required before a paid launch.

## Development and deployment

The site is a static application deployed through GitHub Pages. The GitHub Actions workflow runs JavaScript syntax and application wiring checks, validates the chess PGN and course positions, checks required navigation/content safeguards, and deploys the site.

See [CHESS-CREDITS.txt](CHESS-CREDITS.txt) for chess data and engine attribution.