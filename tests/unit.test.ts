import { describe, expect, it } from "vitest";
import { addDays, hourIn, isoWeekday, todayIn, weekOf } from "@/lib/dates";
import { themeSchema } from "@/lib/theme";
import { initials, safeNext } from "@/lib/utils";
import { signupSchema } from "@/lib/validation/auth";
import { createGoalSchema } from "@/lib/validation/goal";
import { notificationSchema, profileSchema, regionSchema } from "@/lib/validation/profile";
import { sniffImage } from "@/server/image";

describe("dates", () => {
  it("uses the user's zone for today", () => {
    const now = new Date("2027-01-01T20:00:00Z");
    expect(todayIn("Asia/Kolkata", now)).toBe("2027-01-02");
    expect(todayIn("America/New_York", now)).toBe("2027-01-01");
    expect(hourIn("Asia/Kolkata", now)).toBe(1);
  });
  it("respects the week start", () => {
    expect(isoWeekday("2027-01-03")).toBe(7); // Sunday
    expect(weekOf("2027-01-03", 1)).toEqual({ start: "2026-12-28", end: "2027-01-03" });
    expect(weekOf("2027-01-03", 7)).toEqual({ start: "2027-01-03", end: "2027-01-09" });
  });
  it("adds days across a daylight-saving change and a leap day", () => {
    expect(addDays("2027-03-13", 2)).toBe("2027-03-15");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
});

describe("validation", () => {
  it("normalises signup details and rejects weak ones", () => {
    expect(signupSchema.parse({ name: " Asha ", email: " ASHA@Example.com ", password: "longenough" })).toEqual({
      name: "Asha", email: "asha@example.com", password: "longenough",
    });
    expect(signupSchema.safeParse({ name: " ", email: "x", password: "short" }).error?.issues).toHaveLength(3);
  });
  it("checks goal dates and numbers, and refuses unknown fields", () => {
    const base = { title: "Read", startDate: "2027-01-10" };
    expect(createGoalSchema.parse({ ...base, endDate: "", targetValue: "", unit: "" })).toMatchObject({ endDate: null, targetValue: null, unit: null, currentValue: 0 });
    expect(createGoalSchema.safeParse({ ...base, endDate: "2027-01-09" }).success).toBe(false);
    expect(createGoalSchema.safeParse({ ...base, targetValue: "0" }).success).toBe(false);
    expect(createGoalSchema.safeParse({ ...base, userId: "someone-else" }).success).toBe(false);
  });
  it("validates profile, region and quiet hours", () => {
    const empty = { name: "A", username: "", dateOfBirth: "", heightCm: "", targetWeightKg: "", dailyCalorieTarget: "", interests: [] };
    expect(profileSchema.parse(empty)).toMatchObject({ username: null, heightCm: null });
    expect(profileSchema.safeParse({ ...empty, username: "a b" }).success).toBe(false);
    expect(profileSchema.safeParse({ ...empty, dateOfBirth: "2999-01-01" }).success).toBe(false);
    expect(regionSchema.safeParse({ timezone: "Mars/Base" }).success).toBe(false);
    const n = { enabled: true, tone: "FUNNY", upcomingTask: true, missedTask: true, dailySummary: true, weeklySummary: true, challenge: true, summaryMinute: 1260 };
    expect(notificationSchema.safeParse({ ...n, quietStartMinute: 1320, quietEndMinute: null }).success).toBe(false);
    expect(notificationSchema.safeParse({ ...n, quietStartMinute: 1320, quietEndMinute: 420 }).success).toBe(true);
    expect(themeSchema.safeParse({ mode: "dark", accent: "pink" }).success).toBe(false);
  });
});

describe("helpers", () => {
  it("only follows in-app addresses after login", () => {
    expect(safeNext("/app/goals")).toBe("/app/goals");
    for (const bad of ["//evil.com", "https://evil.com", "/app/../login", "/apple", undefined, ["/app"]]) expect(safeNext(bad)).toBe("/app");
  });
  it("makes initials", () => expect(initials("Asha Rani Devi")).toBe("AR"));
  it("recognises images by content, not by name", () => {
    expect(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpeg");
    expect(sniffImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("png");
    expect(sniffImage(new TextEncoder().encode("RIFFxxxxWEBPVP8 "))).toBe("webp");
    expect(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });
});
