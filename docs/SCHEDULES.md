# How schedules, missed days and streaks are counted

Everything uses the user's local date, from the time zone in their settings. The code is `src/lib/schedule.ts`, and `tests/schedule.test.ts` covers each rule.

## Planned days

- **Every day, chosen weekdays, exact dates:** the day itself is planned.
- **Monthly:** the chosen days. In a shorter month, 29, 30 and 31 move to the last day.
- **Times per week:** no single day is planned. Any day of the user's week can be used.

Only planned days can be completed, or any running day for a times-per-week plan. Past days can be corrected. Future days can't be completed.

## Missed

- A planned day is missed once it is over without a completion.
- A times-per-week plan misses only the sessions still owed when the week ends.
- Unplanned and paused days are never missed.
- A week cut short by a start, an end or a pause owes a fair share. Three times a week over five days is 3 × 5 ÷ 7, rounded to 2.

## Today's percentage

Counts tasks planned for today and tasks already done today. A times-per-week task joins the count only when every remaining day of the week is needed to reach its target.

## Streaks

- **Overall streak:** days in a row with at least one completed task. Days with nothing planned are skipped. A day breaks the streak when something was planned and nothing was done.
- **Routine streak:** planned days in a row with every task done.
- **Times-per-week routine:** weeks in a row that met the target.
- Today, or the current week, can't break a streak until it is over.

## Changes and pauses

- Editing a schedule or a task list applies from today. Earlier days keep what they had.
- A removed task keeps its history and points.
- Pausing starts today. After resuming, today counts again.
- A paused challenge gets its days back at the end.

## Points

Each task can earn points once per date. The database allows one log per task and date, so repeated or simultaneous taps can't add points twice. Undoing removes the points. Deleting a routine or challenge deletes its points too, while archiving keeps them.

## Learning hours

The minutes on completed tasks of routines in the **Learning** category. The planned minutes are filled in on completion and can be edited in the routine's history.
