-- Phase 2: schedule history, pauses, and task start and end dates.
-- Adds columns only. No existing row is removed.

-- AlterTable
ALTER TABLE "UserProfile" ADD COLUMN     "fitnessPreferences" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Routine" ADD COLUMN     "pauses" JSONB NOT NULL DEFAULT '[]';

-- AlterTable
ALTER TABLE "RoutineTask" ADD COLUMN     "endsOn" DATE,
ADD COLUMN     "startsOn" DATE;

-- AlterTable
ALTER TABLE "Challenge" ADD COLUMN     "endedOn" DATE,
ADD COLUMN     "pauses" JSONB NOT NULL DEFAULT '[]';

-- AlterTable
ALTER TABLE "ChallengeTask" ADD COLUMN     "endsOn" DATE,
ADD COLUMN     "startsOn" DATE;

-- A routine can now have several schedules, each with the date it applies from.
-- Existing schedules apply from the day their routine started.
ALTER TABLE "RoutineSchedule" ADD COLUMN     "effectiveFrom" DATE;
UPDATE "RoutineSchedule" s SET "effectiveFrom" = r."startDate" FROM "Routine" r WHERE r."id" = s."routineId";
ALTER TABLE "RoutineSchedule" ALTER COLUMN "effectiveFrom" SET NOT NULL;

-- DropIndex
DROP INDEX "RoutineSchedule_routineId_key";

-- CreateIndex
CREATE UNIQUE INDEX "RoutineSchedule_routineId_effectiveFrom_key" ON "RoutineSchedule"("routineId", "effectiveFrom");
