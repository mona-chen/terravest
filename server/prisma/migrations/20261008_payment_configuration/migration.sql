CREATE TYPE "PaymentConfigurationStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'RETIRED');
CREATE TABLE "PaymentConfiguration" (
  "id" TEXT NOT NULL,
  "contactEmail" TEXT NOT NULL,
  "contactPhone" TEXT NOT NULL DEFAULT '',
  "settlementCurrency" TEXT NOT NULL,
  "instructions" TEXT NOT NULL,
  "status" "PaymentConfigurationStatus" NOT NULL DEFAULT 'DRAFT',
  "createdById" TEXT NOT NULL,
  "approvedById" TEXT,
  "approvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PaymentConfiguration_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PaymentConfiguration_status_createdAt_idx" ON "PaymentConfiguration"("status", "createdAt");
CREATE UNIQUE INDEX "PaymentConfiguration_one_published_key" ON "PaymentConfiguration"("status") WHERE "status" = 'PUBLISHED';
ALTER TABLE "PaymentConfiguration" ADD CONSTRAINT "PaymentConfiguration_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PaymentConfiguration" ADD CONSTRAINT "PaymentConfiguration_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
