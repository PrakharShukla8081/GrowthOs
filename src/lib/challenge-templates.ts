import type { ScheduleInput } from "./validation/routine";

export type ChallengeTemplate = {
  key: string;
  title: string;
  durationDays: number;
  description: string;
  tasks: { title: string; schedule: ScheduleInput; points: number }[];
};
const daily: ScheduleInput = { type: "DAILY" };
const times = (timesPerWeek: number): ScheduleInput => ({ type: "FLEXIBLE_WEEKLY", timesPerWeek });

/** Starting points only. Everything can be changed before the challenge begins. */
export const CHALLENGE_TEMPLATES: ChallengeTemplate[] = [
  {
    key: "7-day", title: "7 day reset", durationDays: 7,
    description: "A short week of basics to get moving again.",
    tasks: [
      { title: "Walk for 20 minutes", schedule: daily, points: 10 },
      { title: "Read 10 pages", schedule: daily, points: 10 },
      { title: "No phone for the last 30 minutes of the day", schedule: daily, points: 10 },
    ],
  },
  {
    key: "20-day", title: "20 day skill sprint", durationDays: 20,
    description: "Work on one skill until it starts to feel familiar.",
    tasks: [
      { title: "Practise for 30 minutes", schedule: daily, points: 15 },
      { title: "Write down one thing you learned", schedule: daily, points: 5 },
      { title: "Show your work to someone", schedule: times(1), points: 25 },
    ],
  },
  {
    key: "30-day", title: "30 day habit builder", durationDays: 30,
    description: "A month of movement, learning and a little reflection.",
    tasks: [
      { title: "Exercise", schedule: times(4), points: 15 },
      { title: "Learn something for 30 minutes", schedule: daily, points: 10 },
      { title: "Write three lines in a journal", schedule: daily, points: 5 },
    ],
  },
  {
    key: "75-hard", title: "75 Hard", durationDays: 75,
    description: "An editable version of the popular challenge. This is not medical or fitness advice: change the tasks to suit your health, and talk to a doctor first if you're unsure.",
    tasks: [
      { title: "Workout", schedule: daily, points: 15 },
      { title: "Second workout, outdoors", schedule: daily, points: 15 },
      { title: "Follow your own food plan", schedule: daily, points: 10 },
      { title: "Drink the water you planned", schedule: daily, points: 10 },
      { title: "Read 10 pages of non-fiction", schedule: daily, points: 10 },
      { title: "Take a progress photo", schedule: daily, points: 5 },
    ],
  },
  {
    key: "90-day", title: "90 day transformation", durationDays: 90,
    description: "A full quarter for one bigger change, with room for rest days.",
    tasks: [
      { title: "Work on your main goal for 45 minutes", schedule: { type: "WEEKDAYS", weekdays: [1, 2, 3, 4, 5] }, points: 15 },
      { title: "Exercise", schedule: times(3), points: 15 },
      { title: "Review the week and plan the next", schedule: { type: "WEEKDAYS", weekdays: [7] }, points: 20 },
    ],
  },
];
