-- CreateTable
CREATE TABLE "order_closures" (
    "id" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "order_closures_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "order_closures_startDate_idx" ON "order_closures"("startDate");

