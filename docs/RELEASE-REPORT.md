# Release report

Phase 3 details. Phases 1 and 2 are described in [PHASE-2-REPORT.md](PHASE-2-REPORT.md).

## Added in Phase 3

| Module | What works |
| --- | --- |
| Food list | 3,343 foods in 26 categories with calories, macros, source and portion weights. Each shows USDA reference or Recipe estimate. |
| Food search | English and Hindi names, near spellings, categories, small, medium and large where the source gives a weight, grams, ml, custom amounts, calories before adding |
| Diary | Five meal types with named custom meals, edit, delete, any date, totals, macros, target and remaining |
| My foods | Private foods with any serving size, reusable |
| Food photos | Camera or gallery, estimate with confidence, assumptions and questions, full editing, saved only after confirmation |
| AI assistant | Conversations, plans that can be edited, confirmed or declined, progress summaries, limits, delete one or all |
| Reminders | Tasks, missed tasks, daily and weekly summary, challenges, four tones, quiet hours, time zones, push and a list in the app |
| Installable app | Manifest, icons, install button, offline page, push permission |
| Reports and export | Weekly and monthly CSV, habits, food, weight and workouts CSV, all data as JSON, calorie trend |
| Public pages | Draft privacy policy and terms |

## Migrations, in order

1. `20270101000000_init`
2. `20270101010000_core_modules`
3. `20270101020000_nutrition_ai_push`: food search and portions, diary details, push subscriptions, delivery status, AI usage and plan status. It also turns on the `pg_trgm` extension. No data is removed.

After the third one, run `npm run db:seed`.

## Tested

- Automated tests: type check, lint, production build and the full test suite against real PostgreSQL. They cover user isolation on every route, nutrition maths, duplicate requests, AI limits and failures, consent, reminder timing, quiet hours, time zones and retries.
- Journeys A to H in Chrome at 360 pixels, with layout checks at 390, 768 and 1280.

| Journey | Result |
| --- | --- |
| A. Signup to progress | Passed |
| B. Search and log food | Passed |
| C. Photo to diary | Passed with a stand-in for Gemini |
| D. AI plan to routines | Passed with a stand-in for Gemini |
| E. Challenge and points | Passed |
| F. Notes | Passed |
| G. Reminder at the set time | Passed up to the browser: the scheduler created it on time and once, and the service worker showed a push message. Delivery through Google's or Apple's push service was not possible here. |
| H. Two users | Passed |

## Not tested

Real Gemini answers, real push delivery, Resend, Cloudinary, Vercel, Neon and physical phones. Run `npm run setup:check`, then try each on your own deployment before inviting anyone.

## Suggested next steps

1. Email verification, which would also stop signup from revealing registered addresses.
2. More Indian dishes, from a source whose licence allows it.
3. The interface in Hindi.
4. Automated browser tests in GitHub Actions.
5. Error tracking such as Sentry, with personal data filtered out.
6. Paid plans, if you want them. No existing table has to change.
