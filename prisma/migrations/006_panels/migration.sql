-- AlterTable
ALTER TABLE "User" ADD COLUMN     "alternate" TEXT,
ADD COLUMN     "blocked" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "news" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "orderAlerts" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "restockAlerts" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "useAlternate" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Address" ADD COLUMN     "city" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "postal" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "primary" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "province" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "recipient" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "street" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "ProductReview" ADD COLUMN     "answer" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "question" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "couponCode" TEXT,
ADD COLUMN     "memo" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Inbox" ADD COLUMN     "department" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "orderCode" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "subject" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Coupon" ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "cap" INTEGER,
ADD COLUMN     "ends" TIMESTAMP(3),
ADD COLUMN     "perPerson" INTEGER,
ADD COLUMN     "starts" TIMESTAMP(3),
ADD COLUMN     "target" TEXT,
ADD COLUMN     "visible" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "seen" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "OrderEvent" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OrderEvent_orderId_idx" ON "OrderEvent"("orderId");

-- AddForeignKey
ALTER TABLE "OrderEvent" ADD CONSTRAINT "OrderEvent_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
