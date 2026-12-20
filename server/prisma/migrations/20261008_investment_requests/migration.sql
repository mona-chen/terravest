ALTER TABLE "User" ALTER COLUMN "status" SET DEFAULT 'PENDING';

CREATE TYPE "InvestmentRequestStatus" AS ENUM ('PENDING', 'CONTACTED', 'DECLINED', 'FUNDED');

CREATE TABLE "InvestmentRequest" (
  "id" TEXT NOT NULL,
  "investorId" TEXT NOT NULL,
  "opportunityId" TEXT NOT NULL,
  "amount" DECIMAL(65,30) NOT NULL,
  "status" "InvestmentRequestStatus" NOT NULL DEFAULT 'PENDING',
  "paymentReference" TEXT,
  "verifiedById" TEXT,
  "verifiedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "InvestmentRequest_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "InvestmentRequest_paymentReference_key" ON "InvestmentRequest"("paymentReference");
CREATE INDEX "InvestmentRequest_investorId_createdAt_idx" ON "InvestmentRequest"("investorId", "createdAt");
CREATE INDEX "InvestmentRequest_opportunityId_status_idx" ON "InvestmentRequest"("opportunityId", "status");
CREATE UNIQUE INDEX "InvestmentRequest_open_request_key" ON "InvestmentRequest"("investorId", "opportunityId") WHERE "status" IN ('PENDING', 'CONTACTED');
ALTER TABLE "InvestmentRequest" ADD CONSTRAINT "InvestmentRequest_investorId_fkey" FOREIGN KEY ("investorId") REFERENCES "Investor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "InvestmentRequest" ADD CONSTRAINT "InvestmentRequest_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "InvestmentRequest" ADD CONSTRAINT "InvestmentRequest_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "CapitalCall" ADD COLUMN "paymentReference" TEXT;
ALTER TABLE "CapitalCall" ADD COLUMN "verifiedById" TEXT;
CREATE UNIQUE INDEX "CapitalCall_paymentReference_key" ON "CapitalCall"("paymentReference");
ALTER TABLE "CapitalCall" ADD CONSTRAINT "CapitalCall_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
