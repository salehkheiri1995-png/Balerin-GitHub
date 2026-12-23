-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "fabric" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "length" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "restocked" TIMESTAMP(3),
ADD COLUMN     "wash" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "weight" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "ProductReview" ADD COLUMN     "rating" INTEGER;

-- AlterTable
ALTER TABLE "Cart" ADD COLUMN     "touched" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "Content" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL DEFAULT '',
    "image" TEXT NOT NULL DEFAULT '',
    "link" TEXT NOT NULL DEFAULT '',
    "codes" TEXT NOT NULL DEFAULT '',
    "percent" INTEGER NOT NULL DEFAULT 0,
    "starts" TIMESTAMP(3),
    "ends" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Content_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Inbox" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "contact" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "created" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Inbox_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Watch" (
    "id" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "Watch_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Content_kind_active_idx" ON "Content"("kind", "active");

-- CreateIndex
CREATE INDEX "Inbox_kind_done_idx" ON "Inbox"("kind", "done");

-- CreateIndex
CREATE UNIQUE INDEX "Watch_variantId_userId_key" ON "Watch"("variantId", "userId");

-- AddForeignKey
ALTER TABLE "Watch" ADD CONSTRAINT "Watch_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Watch" ADD CONSTRAINT "Watch_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

