import type { Screen } from "@/components/marketing/phone";

/** The features page, grouped by what someone is trying to do. */
export const MODULE_GROUPS: { title: string; text: string; screen: Screen; items: { name: string; text: string }[] }[] = [
  {
    title: "Plan what matters",
    text: "Start with a goal, then give it a routine that fits your week.",
    screen: "goals",
    items: [
      { name: "Goals", text: "Set a target with a number, a unit and an end date, then see how far along you are." },
      { name: "Routines and habits", text: "Daily habits, fixed days like Monday, Wednesday and Friday, or flexible plans such as three times a week. Days you didn't plan never count as missed." },
      { name: "Challenges", text: "Start from a 7, 20, 30, 75 or 90 day template and change anything in it, or write your own." },
      { name: "Calendar", text: "Routines, challenges and goal dates together, by month, week or day." },
    ],
  },
  {
    title: "Know what you eat",
    text: "A food diary that understands roti, dal and idli as well as pasta and salad.",
    screen: "food",
    items: [
      { name: "Food diary", text: "Search over 3,300 foods, choose a portion, and see calories, protein, carbs and fat for each meal." },
      { name: "My foods", text: "Save your own dishes with any serving size, and pick them again without typing." },
      { name: "Food photos", text: "Take a picture of your plate for an estimate you can correct before it is saved." },
    ],
  },
  {
    title: "Look after your body",
    text: "Log a workout or a glass of water, and follow the trend instead of a single day.",
    screen: "fitness",
    items: [
      { name: "Weight", text: "Every entry on one chart, with the distance to your own target." },
      { name: "Workouts", text: "Gym, running, walking or anything you name, with time, distance and notes." },
      { name: "Water, sleep and protein", text: "One short entry a day." },
    ],
  },
  {
    title: "See how it adds up",
    text: "Reports are drawn only from what you logged. A gap means there was no entry, never a guess.",
    screen: "progress",
    items: [
      { name: "Weekly and monthly reports", text: "This week beside last week, streaks, points and badges, and a file you can download." },
      { name: "Notes", text: "Private notes in folders, with tags and pins for the ones you need often." },
      { name: "Reminders", text: "A nudge at the time you choose, in a friendly, funny, motivational or strict tone, with quiet hours." },
      { name: "AI assistant", text: "Ask for a weekly plan that fits your hours, or a summary of your week. Nothing is added until you've reviewed it." },
      { name: "Themes", text: "Light, dark or system mode with six accent colours, saved to your account." },
    ],
  },
];
