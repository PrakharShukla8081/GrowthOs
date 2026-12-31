-- Phase 3: food catalogue, diary details, AI usage and push notifications.
-- Adds columns, tables and indexes. No existing row is removed.

-- Trigram matching, for fast food search. Neon and Supabase both support it.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- CreateEnum
CREATE TYPE "PushStatus" AS ENUM ('NONE', 'PENDING', 'SENT', 'FAILED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "ProposalStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AIUsageKind" AS ENUM ('CHAT', 'FOOD_SCAN');

-- DropIndex
DROP INDEX "FoodItem_name_idx";

-- AlterTable
ALTER TABLE "UserProfile" ADD COLUMN     "aiConsentAt" TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "NotificationPreference" ADD COLUMN     "summaryMinute" SMALLINT NOT NULL DEFAULT 1260;

-- AlterTable
ALTER TABLE "FoodItem" ADD COLUMN     "gramsPerMl" DECIMAL(6,3),
ADD COLUMN     "isEstimate" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "keywords" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "rank" SMALLINT NOT NULL DEFAULT 0,
ADD COLUMN     "searchText" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "sourceName" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "FoodLog" ADD COLUMN     "amount" DECIMAL(12,2),
ADD COLUMN     "clientKey" TEXT,
ADD COLUMN     "portionLabel" TEXT,
ALTER COLUMN "calories" SET DATA TYPE DECIMAL(12,4),
ALTER COLUMN "proteinG" SET DATA TYPE DECIMAL(12,4),
ALTER COLUMN "carbsG" SET DATA TYPE DECIMAL(12,4),
ALTER COLUMN "fatG" SET DATA TYPE DECIMAL(12,4);

UPDATE "FoodLog" SET "amount" = "quantity";
ALTER TABLE "FoodLog" ALTER COLUMN "amount" SET NOT NULL;

-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "nextAttemptAt" TIMESTAMPTZ(3),
ADD COLUMN     "pushAttempts" SMALLINT NOT NULL DEFAULT 0,
ADD COLUMN     "pushStatus" "PushStatus" NOT NULL DEFAULT 'NONE',
ADD COLUMN     "sentAt" TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "AIMessage" ADD COLUMN     "proposalStatus" "ProposalStatus";

-- CreateTable
CREATE TABLE "FoodPortion" (
    "id" TEXT NOT NULL,
    "foodItemId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "grams" DECIMAL(10,2) NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "FoodPortion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PushSubscription" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "PushSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIUsage" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "kind" "AIUsageKind" NOT NULL,
    "requests" INTEGER NOT NULL DEFAULT 0,
    "inputTokens" INTEGER NOT NULL DEFAULT 0,
    "outputTokens" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "AIUsage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FoodPortion_foodItemId_label_key" ON "FoodPortion"("foodItemId", "label");

-- CreateIndex
CREATE UNIQUE INDEX "PushSubscription_endpoint_key" ON "PushSubscription"("endpoint");

-- CreateIndex
CREATE INDEX "PushSubscription_userId_idx" ON "PushSubscription"("userId");

-- CreateIndex
CREATE INDEX "AIUsage_date_idx" ON "AIUsage"("date");

-- CreateIndex
CREATE UNIQUE INDEX "AIUsage_userId_date_kind_key" ON "AIUsage"("userId", "date", "kind");

-- CreateIndex
CREATE INDEX "FoodItem_searchText_idx" ON "FoodItem" USING GIN ("searchText" gin_trgm_ops);

-- CreateIndex
CREATE UNIQUE INDEX "FoodLog_userId_clientKey_key" ON "FoodLog"("userId", "clientKey");

-- CreateIndex
CREATE INDEX "Notification_pushStatus_nextAttemptAt_idx" ON "Notification"("pushStatus", "nextAttemptAt");

-- AddForeignKey
ALTER TABLE "FoodPortion" ADD CONSTRAINT "FoodPortion_foodItemId_fkey" FOREIGN KEY ("foodItemId") REFERENCES "FoodItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PushSubscription" ADD CONSTRAINT "PushSubscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIUsage" ADD CONSTRAINT "AIUsage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Rules Prisma cannot express.
ALTER TABLE "FoodItem" ADD CONSTRAINT "FoodItem_density_check" CHECK ("gramsPerMl" IS NULL OR "gramsPerMl" > 0);
ALTER TABLE "FoodPortion" ADD CONSTRAINT "FoodPortion_grams_check" CHECK ("grams" > 0);
ALTER TABLE "FoodLog" ADD CONSTRAINT "FoodLog_amount_check" CHECK ("amount" > 0);
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_summary_check" CHECK ("summaryMinute" BETWEEN 0 AND 1439);
ALTER TABLE "AIUsage" ADD CONSTRAINT "AIUsage_counts_check" CHECK ("requests" >= 0 AND "inputTokens" >= 0 AND "outputTokens" >= 0);
ALTER TABLE "AIMessage" ADD CONSTRAINT "AIMessage_proposal_check" CHECK (("proposal" IS NULL) = ("proposalStatus" IS NULL));
