# Database

```mermaid
erDiagram
  User ||--o{ Session : has
  User ||--o{ Account : "logs in with"
  User ||--o| UserProfile : has
  User ||--o| UserThemePreference : has
  User ||--o| NotificationPreference : has
  User ||--o{ Goal : owns
  User ||--o{ Routine : owns
  Goal |o--o{ Routine : "supported by"
  Routine ||--|{ RoutineSchedule : "follows, by date"
  Routine ||--o{ RoutineTask : contains
  RoutineTask ||--o{ HabitLog : "one per date"
  User ||--o{ Challenge : owns
  Challenge ||--o{ ChallengeTask : contains
  ChallengeTask ||--o{ ChallengeLog : "one per date"
  User ||--o{ CustomFood : owns
  User ||--o{ FoodLog : owns
  FoodItem |o--o{ FoodLog : "reference for"
  CustomFood |o--o{ FoodLog : "reference for"
  User ||--o{ WeightLog : "one per date"
  User ||--o{ WorkoutLog : owns
  User ||--o{ WellnessLog : "one per date"
  User ||--o{ NoteFolder : owns
  User ||--o{ Note : owns
  NoteFolder |o--o{ Note : holds
  FoodItem ||--o{ FoodPortion : "measured in"
  User ||--o{ Notification : receives
  User ||--o{ PushSubscription : "receives on"
  User ||--o{ AIUsage : "counted per day"
  User ||--o{ AIConversation : owns
  AIConversation ||--o{ AIMessage : contains
```

Two tables stand alone: `Verification` (password reset tokens) and `RateLimit`.
Every table marked "contains" or "one per date" also has its own `userId`.

## Rules

- **Ownership.** Links between personal records use `(parentId, userId)`, so the database refuses a link to another user's record.
- **Deleting.** Deleting a user removes everything they own. Deleting a goal, folder or custom food keeps the routines, notes and diary entries that used it; the service removes the link first.
- **Dates.** Diary-style dates are `DATE` columns holding the user's local date. Moments are `timestamptz`.
- **Weeks.** `UserProfile.weekStartsOn` is an ISO weekday, 1 = Monday to 7 = Sunday.
- **Numbers.** Food and body measurements are decimals, never floating point.
- **Food diary.** Name and nutrition are copied into each entry, so later edits to a food don't change the past.

## Schedules

| Type | Field used | Example |
| --- | --- | --- |
| `DAILY` | none | Every day |
| `WEEKDAYS` | `weekdays` | `{1,3,5}`: Monday, Wednesday, Friday |
| `FLEXIBLE_WEEKLY` | `timesPerWeek` | `3`: any three days in the user's week |
| `MONTHLY` | `monthDays` | `{1,31}`: a missing day falls on the month's last day |
| `CUSTOM_DATES` | `customDates` | Exact dates |

CHECK constraints reject a schedule whose fields don't match its type.

A routine can have several schedules. Each one applies from its `effectiveFrom` date, so editing a schedule adds a row and past days keep the plan they had. How they are counted is in [SCHEDULES.md](SCHEDULES.md).

`Routine.pauses` and `Challenge.pauses` hold paused date ranges as JSON, because they are only ever read together with their parent. `RoutineTask` and `ChallengeTask` have `startsOn` and `endsOn` for tasks that join or leave part of the way through.

## Changing the schema

Edit `schema.prisma`, then run `npm run db:migrate` against a development database. The CHECK constraints at the end of the first migration can't be expressed in Prisma's schema, so keep them if you ever combine migrations.
