/*
  Warnings:

  - Added the required column `plan_type` to the `subscriptions` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "PlanType" AS ENUM ('free', 'pro', 'enterprise');

-- AlterEnum
ALTER TYPE "PurchaseType" ADD VALUE 'subscription';

-- AlterTable
ALTER TABLE "purchases" ADD COLUMN     "plan_type" "PlanType";

-- AlterTable
ALTER TABLE "subscriptions" ADD COLUMN     "plan_type" "PlanType" NOT NULL;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "daily_credits_used" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "is_enterprise" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "last_daily_reset" TIMESTAMP(3),
ADD COLUMN     "plan_type" "PlanType" NOT NULL DEFAULT 'free';

-- CreateIndex
CREATE INDEX "purchases_plan_type_idx" ON "purchases"("plan_type");

-- CreateIndex
CREATE INDEX "subscriptions_plan_type_idx" ON "subscriptions"("plan_type");
