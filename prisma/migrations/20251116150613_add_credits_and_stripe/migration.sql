/*
  Warnings:

  - You are about to drop the column `credits_used` on the `messages` table. All the data in the column will be lost.
  - You are about to drop the column `lemonsqueezy_id` on the `subscriptions` table. All the data in the column will be lost.
  - You are about to drop the column `daily_credits_used` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `last_credit_refill` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `last_daily_reset` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `lemonsqueezy_customer_id` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `purchased_credits` on the `users` table. All the data in the column will be lost.
  - You are about to drop the `purchases` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[stripe_subscription_id]` on the table `subscriptions` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[stripe_customer_id]` on the table `users` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `stripe_subscription_id` to the `subscriptions` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "CreditAction" AS ENUM ('daily_reset', 'usage', 'refund', 'bonus', 'admin_adjustment');

-- DropForeignKey
ALTER TABLE "purchases" DROP CONSTRAINT "purchases_user_id_fkey";

-- DropIndex
DROP INDEX "subscriptions_lemonsqueezy_id_key";

-- DropIndex
DROP INDEX "users_lemonsqueezy_customer_id_key";

-- AlterTable
ALTER TABLE "messages" DROP COLUMN "credits_used";

-- AlterTable
ALTER TABLE "subscriptions" DROP COLUMN "lemonsqueezy_id",
ADD COLUMN     "stripe_subscription_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "users" DROP COLUMN "daily_credits_used",
DROP COLUMN "last_credit_refill",
DROP COLUMN "last_daily_reset",
DROP COLUMN "lemonsqueezy_customer_id",
DROP COLUMN "purchased_credits",
ADD COLUMN     "credits_used" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "last_credit_reset" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "stripe_customer_id" TEXT,
ALTER COLUMN "credits" SET DEFAULT 10;

-- DropTable
DROP TABLE "purchases";

-- DropEnum
DROP TYPE "PurchaseStatus";

-- DropEnum
DROP TYPE "PurchaseType";

-- CreateTable
CREATE TABLE "credit_history" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "action" "CreditAction" NOT NULL,
    "amount" INTEGER NOT NULL,
    "balance" INTEGER NOT NULL,
    "description" TEXT,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "credit_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "credit_history_user_id_idx" ON "credit_history"("user_id");

-- CreateIndex
CREATE INDEX "credit_history_created_at_idx" ON "credit_history"("created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "subscriptions_stripe_subscription_id_key" ON "subscriptions"("stripe_subscription_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_stripe_customer_id_key" ON "users"("stripe_customer_id");

-- AddForeignKey
ALTER TABLE "credit_history" ADD CONSTRAINT "credit_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
