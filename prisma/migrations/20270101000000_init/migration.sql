-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "GoalStatus" AS ENUM ('ACTIVE', 'PAUSED', 'COMPLETED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "Priority" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "Category" AS ENUM ('HEALTH', 'FITNESS', 'NUTRITION', 'LEARNING', 'COMMUNICATION', 'CAREER', 'PERSONAL_BRAND', 'FINANCE', 'MINDFULNESS', 'OTHER');

-- CreateEnum
CREATE TYPE "RoutineStatus" AS ENUM ('ACTIVE', 'PAUSED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ScheduleType" AS ENUM ('DAILY', 'WEEKDAYS', 'FLEXIBLE_WEEKLY', 'MONTHLY', 'CUSTOM_DATES');

-- CreateEnum
CREATE TYPE "LogStatus" AS ENUM ('COMPLETED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "ChallengeStatus" AS ENUM ('ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "FoodSource" AS ENUM ('REFERENCE', 'USER_ENTERED', 'AI_ESTIMATE');

-- CreateEnum
CREATE TYPE "MeasureUnit" AS ENUM ('G', 'ML', 'PIECE', 'SERVING');

-- CreateEnum
CREATE TYPE "MealType" AS ENUM ('BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER', 'CUSTOM');

-- CreateEnum
CREATE TYPE "WorkoutType" AS ENUM ('GYM', 'RUNNING', 'WALKING', 'CUSTOM');

-- CreateEnum
CREATE TYPE "ReminderTone" AS ENUM ('FRIENDLY', 'FUNNY', 'MOTIVATIONAL', 'STRICT');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('UPCOMING_TASK', 'MISSED_TASK', 'DAILY_SUMMARY', 'WEEKLY_SUMMARY', 'CHALLENGE_REMINDER');

-- CreateEnum
CREATE TYPE "AIRole" AS ENUM ('USER', 'ASSISTANT');

-- CreateEnum
CREATE TYPE "ThemeMode" AS ENUM ('LIGHT', 'DARK', 'SYSTEM');

-- CreateEnum
CREATE TYPE "Accent" AS ENUM ('OCEAN', 'VIOLET', 'EMERALD', 'ROSE', 'AMBER', 'TEAL');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMPTZ(3),
    "refreshTokenExpiresAt" TIMESTAMPTZ(3),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RateLimit" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "lastRequest" BIGINT NOT NULL,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "username" TEXT,
    "dateOfBirth" DATE,
    "heightCm" DECIMAL(5,1),
    "targetWeightKg" DECIMAL(5,2),
    "interests" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "language" TEXT NOT NULL DEFAULT 'en',
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    "weekStartsOn" SMALLINT NOT NULL DEFAULT 1,
    "dailyCalorieTarget" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "UserProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserThemePreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "mode" "ThemeMode" NOT NULL DEFAULT 'SYSTEM',
    "accent" "Accent" NOT NULL DEFAULT 'EMERALD',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "UserThemePreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "tone" "ReminderTone" NOT NULL DEFAULT 'FRIENDLY',
    "upcomingTask" BOOLEAN NOT NULL DEFAULT true,
    "missedTask" BOOLEAN NOT NULL DEFAULT true,
    "dailySummary" BOOLEAN NOT NULL DEFAULT true,
    "weeklySummary" BOOLEAN NOT NULL DEFAULT true,
    "challenge" BOOLEAN NOT NULL DEFAULT true,
    "quietStartMinute" SMALLINT,
    "quietEndMinute" SMALLINT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Goal" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "category" "Category" NOT NULL DEFAULT 'OTHER',
    "priority" "Priority" NOT NULL DEFAULT 'MEDIUM',
    "status" "GoalStatus" NOT NULL DEFAULT 'ACTIVE',
    "startDate" DATE NOT NULL,
    "endDate" DATE,
    "targetValue" DECIMAL(12,2),
    "currentValue" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "unit" TEXT,
    "completedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Goal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Routine" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "goalId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" "Category" NOT NULL DEFAULT 'OTHER',
    "status" "RoutineStatus" NOT NULL DEFAULT 'ACTIVE',
    "startDate" DATE NOT NULL,
    "endDate" DATE,
    "reminderOn" BOOLEAN NOT NULL DEFAULT false,
    "reminderMinute" SMALLINT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Routine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoutineSchedule" (
    "id" TEXT NOT NULL,
    "routineId" TEXT NOT NULL,
    "type" "ScheduleType" NOT NULL,
    "weekdays" SMALLINT[] DEFAULT ARRAY[]::SMALLINT[],
    "timesPerWeek" SMALLINT,
    "monthDays" SMALLINT[] DEFAULT ARRAY[]::SMALLINT[],
    "customDates" DATE[] DEFAULT ARRAY[]::DATE[],
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "RoutineSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoutineTask" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "routineId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "notes" TEXT,
    "durationMinutes" INTEGER,
    "targetValue" DECIMAL(12,2),
    "unit" TEXT,
    "points" INTEGER NOT NULL DEFAULT 10,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "RoutineTask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HabitLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "status" "LogStatus" NOT NULL DEFAULT 'COMPLETED',
    "durationMinutes" INTEGER,
    "value" DECIMAL(12,2),
    "note" TEXT,
    "pointsAwarded" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "HabitLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Challenge" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "templateKey" TEXT,
    "durationDays" INTEGER NOT NULL,
    "startDate" DATE NOT NULL,
    "status" "ChallengeStatus" NOT NULL DEFAULT 'ACTIVE',
    "completedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Challenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChallengeTask" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "challengeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "notes" TEXT,
    "frequency" "ScheduleType" NOT NULL DEFAULT 'DAILY',
    "weekdays" SMALLINT[] DEFAULT ARRAY[]::SMALLINT[],
    "timesPerWeek" SMALLINT,
    "points" INTEGER NOT NULL DEFAULT 10,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ChallengeTask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChallengeLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "pointsAwarded" INTEGER NOT NULL DEFAULT 0,
    "note" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ChallengeLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FoodItem" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "cuisine" TEXT,
    "source" "FoodSource" NOT NULL DEFAULT 'REFERENCE',
    "sourceRef" TEXT NOT NULL,
    "baseQuantity" DECIMAL(10,2) NOT NULL,
    "baseUnit" "MeasureUnit" NOT NULL,
    "calories" DECIMAL(10,2) NOT NULL,
    "proteinG" DECIMAL(10,2),
    "carbsG" DECIMAL(10,2),
    "fatG" DECIMAL(10,2),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "FoodItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomFood" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT,
    "source" "FoodSource" NOT NULL DEFAULT 'USER_ENTERED',
    "baseQuantity" DECIMAL(10,2) NOT NULL,
    "baseUnit" "MeasureUnit" NOT NULL,
    "calories" DECIMAL(10,2) NOT NULL,
    "proteinG" DECIMAL(10,2),
    "carbsG" DECIMAL(10,2),
    "fatG" DECIMAL(10,2),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "CustomFood_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FoodLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "foodItemId" TEXT,
    "customFoodId" TEXT,
    "date" DATE NOT NULL,
    "meal" "MealType" NOT NULL,
    "customMealName" TEXT,
    "foodName" TEXT NOT NULL,
    "source" "FoodSource" NOT NULL,
    "quantity" DECIMAL(10,2) NOT NULL,
    "unit" "MeasureUnit" NOT NULL,
    "calories" DECIMAL(10,2) NOT NULL,
    "proteinG" DECIMAL(10,2),
    "carbsG" DECIMAL(10,2),
    "fatG" DECIMAL(10,2),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "FoodLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeightLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "weightKg" DECIMAL(5,2) NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "WeightLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkoutLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "type" "WorkoutType" NOT NULL,
    "customName" TEXT,
    "durationMinutes" INTEGER NOT NULL,
    "distanceKm" DECIMAL(7,2),
    "notes" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "WorkoutLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WellnessLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "waterMl" INTEGER,
    "sleepMinutes" INTEGER,
    "proteinG" DECIMAL(6,1),
    "note" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "WellnessLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NoteFolder" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "NoteFolder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Note" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "folderId" TEXT,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL DEFAULT '',
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Note_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "href" TEXT,
    "dedupeKey" TEXT NOT NULL,
    "readAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIConversation" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "AIConversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIMessage" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "role" "AIRole" NOT NULL,
    "content" TEXT NOT NULL,
    "proposal" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "AIMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Session_token_key" ON "Session"("token");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE INDEX "Account_userId_idx" ON "Account"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Account_providerId_accountId_key" ON "Account"("providerId", "accountId");

-- CreateIndex
CREATE INDEX "Verification_identifier_idx" ON "Verification"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "RateLimit_key_key" ON "RateLimit"("key");

-- CreateIndex
CREATE UNIQUE INDEX "UserProfile_userId_key" ON "UserProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserProfile_username_key" ON "UserProfile"("username");

-- CreateIndex
CREATE UNIQUE INDEX "UserThemePreference_userId_key" ON "UserThemePreference"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationPreference_userId_key" ON "NotificationPreference"("userId");

-- CreateIndex
CREATE INDEX "Goal_userId_status_createdAt_idx" ON "Goal"("userId", "status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Goal_id_userId_key" ON "Goal"("id", "userId");

-- CreateIndex
CREATE INDEX "Routine_userId_status_idx" ON "Routine"("userId", "status");

-- CreateIndex
CREATE INDEX "Routine_goalId_idx" ON "Routine"("goalId");

-- CreateIndex
CREATE UNIQUE INDEX "Routine_id_userId_key" ON "Routine"("id", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "RoutineSchedule_routineId_key" ON "RoutineSchedule"("routineId");

-- CreateIndex
CREATE INDEX "RoutineTask_routineId_position_idx" ON "RoutineTask"("routineId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "RoutineTask_id_userId_key" ON "RoutineTask"("id", "userId");

-- CreateIndex
CREATE INDEX "HabitLog_userId_date_idx" ON "HabitLog"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "HabitLog_taskId_date_key" ON "HabitLog"("taskId", "date");

-- CreateIndex
CREATE INDEX "Challenge_userId_status_idx" ON "Challenge"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Challenge_id_userId_key" ON "Challenge"("id", "userId");

-- CreateIndex
CREATE INDEX "ChallengeTask_challengeId_position_idx" ON "ChallengeTask"("challengeId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "ChallengeTask_id_userId_key" ON "ChallengeTask"("id", "userId");

-- CreateIndex
CREATE INDEX "ChallengeLog_userId_date_idx" ON "ChallengeLog"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "ChallengeLog_taskId_date_key" ON "ChallengeLog"("taskId", "date");

-- CreateIndex
CREATE INDEX "FoodItem_name_idx" ON "FoodItem"("name");

-- CreateIndex
CREATE INDEX "FoodItem_category_name_idx" ON "FoodItem"("category", "name");

-- CreateIndex
CREATE UNIQUE INDEX "FoodItem_source_sourceRef_key" ON "FoodItem"("source", "sourceRef");

-- CreateIndex
CREATE INDEX "CustomFood_userId_name_idx" ON "CustomFood"("userId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "CustomFood_id_userId_key" ON "CustomFood"("id", "userId");

-- CreateIndex
CREATE INDEX "FoodLog_userId_date_meal_idx" ON "FoodLog"("userId", "date", "meal");

-- CreateIndex
CREATE INDEX "FoodLog_foodItemId_idx" ON "FoodLog"("foodItemId");

-- CreateIndex
CREATE INDEX "FoodLog_customFoodId_idx" ON "FoodLog"("customFoodId");

-- CreateIndex
CREATE UNIQUE INDEX "WeightLog_userId_date_key" ON "WeightLog"("userId", "date");

-- CreateIndex
CREATE INDEX "WorkoutLog_userId_date_idx" ON "WorkoutLog"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "WellnessLog_userId_date_key" ON "WellnessLog"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "NoteFolder_id_userId_key" ON "NoteFolder"("id", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "NoteFolder_userId_name_key" ON "NoteFolder"("userId", "name");

-- CreateIndex
CREATE INDEX "Note_userId_pinned_updatedAt_idx" ON "Note"("userId", "pinned", "updatedAt");

-- CreateIndex
CREATE INDEX "Note_folderId_idx" ON "Note"("folderId");

-- CreateIndex
CREATE INDEX "Notification_userId_readAt_createdAt_idx" ON "Notification"("userId", "readAt", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_userId_dedupeKey_key" ON "Notification"("userId", "dedupeKey");

-- CreateIndex
CREATE INDEX "AIConversation_userId_updatedAt_idx" ON "AIConversation"("userId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "AIConversation_id_userId_key" ON "AIConversation"("id", "userId");

-- CreateIndex
CREATE INDEX "AIMessage_conversationId_createdAt_idx" ON "AIMessage"("conversationId", "createdAt");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserProfile" ADD CONSTRAINT "UserProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserThemePreference" ADD CONSTRAINT "UserThemePreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Goal" ADD CONSTRAINT "Goal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Routine" ADD CONSTRAINT "Routine_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Routine" ADD CONSTRAINT "Routine_goalId_userId_fkey" FOREIGN KEY ("goalId", "userId") REFERENCES "Goal"("id", "userId") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "RoutineSchedule" ADD CONSTRAINT "RoutineSchedule_routineId_fkey" FOREIGN KEY ("routineId") REFERENCES "Routine"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoutineTask" ADD CONSTRAINT "RoutineTask_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoutineTask" ADD CONSTRAINT "RoutineTask_routineId_userId_fkey" FOREIGN KEY ("routineId", "userId") REFERENCES "Routine"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HabitLog" ADD CONSTRAINT "HabitLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HabitLog" ADD CONSTRAINT "HabitLog_taskId_userId_fkey" FOREIGN KEY ("taskId", "userId") REFERENCES "RoutineTask"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Challenge" ADD CONSTRAINT "Challenge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeTask" ADD CONSTRAINT "ChallengeTask_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeTask" ADD CONSTRAINT "ChallengeTask_challengeId_userId_fkey" FOREIGN KEY ("challengeId", "userId") REFERENCES "Challenge"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeLog" ADD CONSTRAINT "ChallengeLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeLog" ADD CONSTRAINT "ChallengeLog_taskId_userId_fkey" FOREIGN KEY ("taskId", "userId") REFERENCES "ChallengeTask"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomFood" ADD CONSTRAINT "CustomFood_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodLog" ADD CONSTRAINT "FoodLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodLog" ADD CONSTRAINT "FoodLog_foodItemId_fkey" FOREIGN KEY ("foodItemId") REFERENCES "FoodItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FoodLog" ADD CONSTRAINT "FoodLog_customFoodId_userId_fkey" FOREIGN KEY ("customFoodId", "userId") REFERENCES "CustomFood"("id", "userId") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "WeightLog" ADD CONSTRAINT "WeightLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkoutLog" ADD CONSTRAINT "WorkoutLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WellnessLog" ADD CONSTRAINT "WellnessLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteFolder" ADD CONSTRAINT "NoteFolder_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_folderId_userId_fkey" FOREIGN KEY ("folderId", "userId") REFERENCES "NoteFolder"("id", "userId") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIConversation" ADD CONSTRAINT "AIConversation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIMessage" ADD CONSTRAINT "AIMessage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIMessage" ADD CONSTRAINT "AIMessage_conversationId_userId_fkey" FOREIGN KEY ("conversationId", "userId") REFERENCES "AIConversation"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Rules Prisma cannot express. Added by hand, keep them when squashing.
-- ---------------------------------------------------------------------------

-- A schedule fills in only the fields that belong to its type.
ALTER TABLE "RoutineSchedule" ADD CONSTRAINT "RoutineSchedule_shape_check" CHECK (
  CASE "type"
    WHEN 'DAILY' THEN cardinality("weekdays") = 0 AND "timesPerWeek" IS NULL AND cardinality("monthDays") = 0 AND cardinality("customDates") = 0
    WHEN 'WEEKDAYS' THEN cardinality("weekdays") BETWEEN 1 AND 7 AND "timesPerWeek" IS NULL AND cardinality("monthDays") = 0 AND cardinality("customDates") = 0
    WHEN 'FLEXIBLE_WEEKLY' THEN cardinality("weekdays") = 0 AND "timesPerWeek" IS NOT NULL AND "timesPerWeek" BETWEEN 1 AND 7 AND cardinality("monthDays") = 0 AND cardinality("customDates") = 0
    WHEN 'MONTHLY' THEN cardinality("weekdays") = 0 AND "timesPerWeek" IS NULL AND cardinality("monthDays") BETWEEN 1 AND 31 AND cardinality("customDates") = 0
    WHEN 'CUSTOM_DATES' THEN cardinality("weekdays") = 0 AND "timesPerWeek" IS NULL AND cardinality("monthDays") = 0 AND cardinality("customDates") >= 1
  END
);
ALTER TABLE "RoutineSchedule" ADD CONSTRAINT "RoutineSchedule_weekdays_check" CHECK ("weekdays" <@ ARRAY[1,2,3,4,5,6,7]::smallint[]);
ALTER TABLE "RoutineSchedule" ADD CONSTRAINT "RoutineSchedule_monthDays_check" CHECK (1 <= ALL("monthDays") AND 31 >= ALL("monthDays"));

ALTER TABLE "ChallengeTask" ADD CONSTRAINT "ChallengeTask_frequency_check" CHECK (
  CASE "frequency"
    WHEN 'DAILY' THEN cardinality("weekdays") = 0 AND "timesPerWeek" IS NULL
    WHEN 'WEEKDAYS' THEN cardinality("weekdays") BETWEEN 1 AND 7 AND "timesPerWeek" IS NULL
    WHEN 'FLEXIBLE_WEEKLY' THEN cardinality("weekdays") = 0 AND "timesPerWeek" IS NOT NULL AND "timesPerWeek" BETWEEN 1 AND 7
    ELSE false
  END
);
ALTER TABLE "ChallengeTask" ADD CONSTRAINT "ChallengeTask_weekdays_check" CHECK ("weekdays" <@ ARRAY[1,2,3,4,5,6,7]::smallint[]);
ALTER TABLE "ChallengeTask" ADD CONSTRAINT "ChallengeTask_points_check" CHECK ("points" BETWEEN 0 AND 1000);

ALTER TABLE "UserProfile" ADD CONSTRAINT "UserProfile_weekStartsOn_check" CHECK ("weekStartsOn" BETWEEN 1 AND 7);
ALTER TABLE "UserProfile" ADD CONSTRAINT "UserProfile_values_check" CHECK ("heightCm" > 0 AND "targetWeightKg" > 0 AND "dailyCalorieTarget" > 0);
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_quiet_check" CHECK (
  ("quietStartMinute" IS NULL AND "quietEndMinute" IS NULL)
  OR ("quietStartMinute" IS NOT NULL AND "quietEndMinute" IS NOT NULL
      AND "quietStartMinute" BETWEEN 0 AND 1439 AND "quietEndMinute" BETWEEN 0 AND 1439)
);

ALTER TABLE "Goal" ADD CONSTRAINT "Goal_dates_check" CHECK ("endDate" IS NULL OR "endDate" >= "startDate");
ALTER TABLE "Goal" ADD CONSTRAINT "Goal_values_check" CHECK ("currentValue" >= 0 AND ("targetValue" IS NULL OR "targetValue" > 0));
ALTER TABLE "Routine" ADD CONSTRAINT "Routine_dates_check" CHECK ("endDate" IS NULL OR "endDate" >= "startDate");
ALTER TABLE "Routine" ADD CONSTRAINT "Routine_reminder_check" CHECK (
  ("reminderMinute" IS NULL OR "reminderMinute" BETWEEN 0 AND 1439)
  AND (NOT "reminderOn" OR "reminderMinute" IS NOT NULL)
);
ALTER TABLE "RoutineTask" ADD CONSTRAINT "RoutineTask_values_check" CHECK ("points" BETWEEN 0 AND 1000 AND "durationMinutes" > 0 AND "targetValue" > 0);
ALTER TABLE "HabitLog" ADD CONSTRAINT "HabitLog_values_check" CHECK (
  "pointsAwarded" >= 0 AND "durationMinutes" >= 0 AND "value" >= 0 AND ("status" = 'COMPLETED' OR "pointsAwarded" = 0)
);
ALTER TABLE "Challenge" ADD CONSTRAINT "Challenge_duration_check" CHECK ("durationDays" BETWEEN 1 AND 366);
ALTER TABLE "ChallengeLog" ADD CONSTRAINT "ChallengeLog_points_check" CHECK ("pointsAwarded" >= 0);

ALTER TABLE "FoodItem" ADD CONSTRAINT "FoodItem_values_check" CHECK ("baseQuantity" > 0 AND "calories" >= 0 AND "proteinG" >= 0 AND "carbsG" >= 0 AND "fatG" >= 0);
ALTER TABLE "CustomFood" ADD CONSTRAINT "CustomFood_values_check" CHECK ("baseQuantity" > 0 AND "calories" >= 0 AND "proteinG" >= 0 AND "carbsG" >= 0 AND "fatG" >= 0);
ALTER TABLE "FoodLog" ADD CONSTRAINT "FoodLog_values_check" CHECK ("quantity" > 0 AND "calories" >= 0 AND "proteinG" >= 0 AND "carbsG" >= 0 AND "fatG" >= 0);
ALTER TABLE "FoodLog" ADD CONSTRAINT "FoodLog_one_source_check" CHECK ("foodItemId" IS NULL OR "customFoodId" IS NULL);
ALTER TABLE "FoodLog" ADD CONSTRAINT "FoodLog_meal_check" CHECK (("meal" = 'CUSTOM') = ("customMealName" IS NOT NULL));

ALTER TABLE "WeightLog" ADD CONSTRAINT "WeightLog_weight_check" CHECK ("weightKg" > 0);
ALTER TABLE "WorkoutLog" ADD CONSTRAINT "WorkoutLog_values_check" CHECK ("durationMinutes" BETWEEN 1 AND 1440 AND "distanceKm" >= 0 AND ("type" <> 'CUSTOM' OR "customName" IS NOT NULL));
ALTER TABLE "WellnessLog" ADD CONSTRAINT "WellnessLog_values_check" CHECK ("waterMl" >= 0 AND "sleepMinutes" BETWEEN 0 AND 1440 AND "proteinG" >= 0);
