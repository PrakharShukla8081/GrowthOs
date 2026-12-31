# Architecture

```
Browser ── page ──> src/app/**            server components
   │                    │
   └── fetch ──> src/app/api/** ── src/server/http.ts   session, origin, rate limit, errors
                        │
                 src/lib/validation/*     Zod, shared with the forms
                        │
                 src/server/services/*    business rules; every query includes userId
                        │
                 src/server/db.ts ──> PostgreSQL
```

| Folder | Holds |
| --- | --- |
| `src/app/(marketing)` | Public pages, prerendered |
| `src/app/(auth)` | Login, signup and password reset |
| `src/app/app` | The private app |
| `src/app/api` | Thin routes: check, validate, call a service |
| `src/server` | Server-only code. Importing it into the browser bundle fails the build. |
| `src/lib` | Shared code with no secrets: validation, dates, theme |
| `src/components` | UI only, no database access or business rules |

## How activity is counted

`src/lib/schedule.ts` is a set of pure functions: which days are planned, what was missed, how long a streak is. `src/server/services/activity.ts` loads routine tasks and challenge tasks into one shape (`Trackable`). The dashboard, calendar and analytics all read that shape, so they can't disagree. Points and badges are always worked out from the logs, never stored as a separate total.

For a user with years of history, every dashboard visit reads all their completion dates. That is fast for thousands of rows. If it ever becomes slow, store a monthly summary.

## AI

- Only `src/server/ai/gemini.ts` talks to Gemini. The model has no tools and no database access. It gets text and returns JSON that is checked with Zod.
- Nothing is sent until the user agrees on the consent screen (`UserProfile.aiConsentAt`).
- The assistant sees active goals, routines and weekly totals. Notes, food entries, name and email are left out.
- A plan is stored as a suggestion on the message. Only `POST /api/ai/proposals/[id]`, sent by the user's own tap, creates routines, and only once.
- Food photos are not stored. The estimate is saved only when the user adds it to the diary.

## Reminders

`/api/cron/notifications` works out what is due in each user's own time zone and writes one row per event. A unique key on user and event stops duplicates, even if two runs overlap. Then it delivers the rows by Web Push, retries failures after 1, 5 and 20 minutes, and drops them after 2 hours. Nothing is sent during quiet hours.

Fixed times: missed tasks at 09:00, the weekly summary at 09:30 on the first day of the week, challenges at 18:00. The user chooses the daily summary and routine times.

## Adding a module

Goals is the worked example. Copy its shape:

1. Schema in `src/lib/validation`.
2. Service in `src/server/services`. `userId` is the first argument and part of every `where`.
3. Route in `src/app/api` wrapped in `userRoute`.
4. Page that calls `requireUser()` and then the service.
5. A test in `tests/isolation.test.ts` where user B tries to reach user A's record and gets 404.

## Security decisions

- **Better Auth** instead of Auth.js: it includes password login, database sessions, expiring single-use reset links and rate limits, which Auth.js leaves to each project.
- Passwords are hashed with scrypt. Sessions live in the database, so logging out or resetting a password ends them immediately.
- The cookie is HttpOnly and SameSite=Lax, and Secure on HTTPS. Changes sent from another site are refused.
- `src/proxy.ts` only redirects signed-out visitors early. Pages and API routes verify the session themselves.
- Someone else's record and a missing record give the same 404.
- Login is limited per IP address and per email, password reset too. Counters are in PostgreSQL, so they hold across Vercel instances.
- Photos are checked by content, limited to 2 MB and re-encoded, which also removes location data.

## Risks

| Risk | Handling |
| --- | --- |
| One user reaching another's data | userId in every query, composite foreign keys, tests |
| Wrong day near midnight or in another time zone | Local dates in DATE columns, zone from the profile, `src/lib/dates.ts` |
| Double points from repeated taps | Unique key on task and date |
| Too many connections on serverless | Pooled address, small pool per instance |
| AI cost or abuse | Per-user and total daily limits, a short-term rate limit, one switch to turn it off (remove the key) |
| A bad production migration | `db:deploy` only, separate databases, backups |
| Inexact food data and AI output | Source stored on every food record; AI proposals wait for confirmation |

## Paid plans later

Nothing for billing exists yet, by design. When it is needed, add a `Subscription` table with a `userId` and check it in the services. No existing table has to change.
