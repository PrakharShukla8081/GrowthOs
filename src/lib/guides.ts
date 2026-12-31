/** Short articles at /guides. Add one here and its page, link and sitemap entry follow. */
export type Guide = { slug: string; title: string; summary: string; sections: { heading?: string; text?: string[]; list?: string[]; table?: { head: string[]; rows: string[][] } }[] };

export const GUIDES: Guide[] = [
  {
    slug: "habits-for-a-changing-week",
    title: "Keep a habit when your week keeps changing",
    summary: "Shifts, travel and family plans break fixed schedules. Here is how to plan around them.",
    sections: [
      { text: ["Most habit plans assume every day looks the same. Then a late meeting or a wedding arrives, one day is missed, and the whole plan feels broken. The plan was the problem, not you."] },
      { heading: "Choose the right kind of schedule", list: [
        "Every day, for small things that fit anywhere, such as ten pages of a book.",
        "Fixed days, when something depends on the day, such as a class on Tuesday and Thursday.",
        "A number of times a week, when only the total matters. Three gym visits count the same whether they happen on Monday or Saturday.",
      ] },
      { heading: "Make the smallest version count", text: ["Decide in advance what a bad day looks like. If the plan is 40 minutes of study, the small version might be reading one page of notes. Write the small version as the task, and treat anything more as a bonus."] },
      { heading: "Tie it to something you already do", text: ["After tea, after brushing, after the school run. A habit that follows another action is easier to remember than one that starts at 7:15."] },
      { heading: "Pause instead of quitting", text: ["If you know you'll be travelling or have exams, pause the routine before it starts to slip. In GrowthOS, paused days are never counted as missed, so your record still tells the truth when you come back."] },
      { heading: "Look back once a week", text: ["Ask two questions. Which days worked, and why? Which routine did I avoid? Change the plan, not your opinion of yourself. A routine you miss every week is usually too long, or in the wrong place."] },
    ],
  },
  {
    slug: "count-calories-in-indian-food",
    title: "How to count calories in home-cooked Indian food",
    summary: "No label, shared pots and unmeasured oil. A practical way to log it anyway.",
    sections: [
      { text: ["A packet of biscuits has a label. Dal from a family pot doesn't. You can still keep a useful diary, as long as you aim for consistent rather than perfect."] },
      { heading: "Count pieces, measure bowls", text: ["Rotis, idlis and parathas are easy, because you can count them. For dal, rice and sabzi, use the same bowl every time and find out once how much it holds. After that, one bowl is one bowl."] },
      { heading: "Some common portions", table: { head: ["Food", "Portion", "Calories"], rows: [
        ["Roti or chapati", "1 medium, 40 g", "120"],
        ["Plain paratha", "1, 70 g", "228"],
        ["Idli", "1, 38 g", "49"],
        ["Plain dosa", "1 medium, 80 g", "168"],
        ["Dal, cooked", "1 cup, 240 g", "348"],
        ["White rice, cooked", "1 cup, 158 g", "204"],
        ["Samosa", "1 large, 100 g", "309"],
      ] }, text: ["These come from the US Department of Agriculture's public food data, which GrowthOS uses. Your own recipe can be higher or lower."] },
      { heading: "Don't forget the oil", text: ["Oil and ghee are the easiest thing to miss. A tablespoon of oil is about 125 calories. If a dish was cooked with a lot of it, log the oil as a separate entry."] },
      { heading: "Save the dishes you repeat", text: ["Most homes cook the same ten or fifteen dishes. Work each one out once, save it as your own food, and logging takes seconds from then on."] },
      { heading: "Watch the week, not the meal", text: ["One festival lunch tells you very little. A few weeks of rough but honest entries tell you a lot. If you have a medical condition, are pregnant, or have had a difficult relationship with food, talk to a doctor or dietitian before following a calorie target."] },
    ],
  },
  {
    slug: "a-30-day-challenge-you-can-finish",
    title: "Plan a 30-day challenge you can finish",
    summary: "Pick one thing, decide what counts, and know what you'll do on day 9.",
    sections: [
      { text: ["Thirty days is long enough to notice a change and short enough to see the end. Many challenges stop early because the first day was planned and the ninth wasn't."] },
      { heading: "Pick one thing", text: ["Walking, or English, or no sugar in tea. Not all three. You can start another when this one ends."] },
      { heading: "Write a task you can answer with yes or no", list: [
        "Instead of \"get fit\", write \"walk for 25 minutes\".",
        "Instead of \"improve my English\", write \"speak aloud for 10 minutes\".",
        "Instead of \"eat better\", write \"eat one fruit before 5 pm\".",
      ] },
      { heading: "Decide the rules before day one", text: ["What happens if you miss a day? A good rule is to carry on the next day and never try to do double. What if you are ill? Pause the challenge. In GrowthOS, a paused challenge gets its days back at the end."] },
      { heading: "Plan for the dull middle", text: ["The first week runs on excitement and the last week on the finish line. For the days in between, set a reminder, tell one person what you're doing, and keep the task small enough for a tired evening."] },
      { heading: "Decide what happens on day 31", text: ["If it helped, turn it into a routine at a pace you can keep, perhaps three times a week. If it didn't, you learned that in a month. Both are good results."] },
    ],
  },
];
