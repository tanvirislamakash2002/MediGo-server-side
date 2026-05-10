/*
  Warnings:

  - You are about to drop the column `rejectionReason` on the `reviews` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "reviews" DROP COLUMN "rejectionReason",
ADD COLUMN     "suspendReason" TEXT,
ADD COLUMN     "suspendedBy" TEXT;
