# Phase 2 report

## Completed

| Module | What works |
| --- | --- |
| Dashboard | Greeting, date, daily percentage, today's tasks with one-tap completion, streak, points, week view, weight, calories from the food log, study time, workouts, goals, quick add |
| Profile | Name, username, photo, date of birth, height, current and target weight, fitness preferences, interests. Time zone and notification choices are in Settings. |
| Goals | Create, edit, delete, pause, resume, complete, reopen, archive, restore, progress, linked routines |
| Routines | Five schedule types, several tasks, minutes, targets, reminder time, linked goal, completion, undo, history, notes, weekly progress, streaks, missed days, pause, archive |
| Challenges | Five editable templates, custom challenges, frequency, points, progress, pause, end early, automatic finish, summary, start again, eight badges |
| Fitness | Weight history and chart, gym, running, walking and other activities, water, sleep, protein, weekly and monthly summary |
| Notes | Folders, create, edit, delete, pin, search, tags, filter by folder |
| Calendar | Month, week and day views with routines, completions, challenge tasks and goal dates |
| Analytics | Weekly and monthly report, daily, weekly and monthly completion, weight, workouts, learning hours, challenge progress |

## Database migrations

`20270101010000_core_modules` adds columns and changes one index. It removes no data.

- `RoutineSchedule.effectiveFrom`, unique together with `routineId` instead of `routineId` alone
- `Routine.pauses`, `Challenge.pauses`, `Challenge.endedOn`
- `RoutineTask` and `ChallengeTask`: `startsOn`, `endsOn`
- `UserProfile.fitnessPreferences`

## Fixed from Phase 1

Two requests arriving together for a brand-new user could both try to create the profile, and one failed. All such writes now retry safely.

## Left for Phase 3 (now built, see RELEASE-REPORT.md)

- Nutrition pages and food search. The calorie tile already reads the food log, which nothing fills yet.
- AI assistant and food photo estimates
- Sending reminders, installable app (PWA), data export, privacy policy and terms

## Not tested here

Vercel, Neon, Resend and Cloudinary with real accounts, and real phones. Browser checks used Chrome at 360, 390, 768, 1024 and 1280 pixels.
