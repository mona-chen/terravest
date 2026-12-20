-- Opportunity offering terms
ALTER TABLE "Opportunity" ADD COLUMN "unitPrice" DECIMAL(65,30) NOT NULL DEFAULT 1;
ALTER TABLE "Opportunity" ADD COLUMN "terms" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Opportunity" ADD COLUMN "riskDisclosure" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Opportunity" ADD COLUMN "closesAt" TIMESTAMP(3);

-- Holdings created from funded requests
ALTER TABLE "PortfolioHolding" ADD COLUMN "investmentRequestId" TEXT;
ALTER TABLE "PortfolioHolding" ADD COLUMN "exitedAt" TIMESTAMP(3);
CREATE UNIQUE INDEX "PortfolioHolding_investmentRequestId_key" ON "PortfolioHolding"("investmentRequestId");
ALTER TABLE "PortfolioHolding" ADD CONSTRAINT "PortfolioHolding_investmentRequestId_fkey" FOREIGN KEY ("investmentRequestId") REFERENCES "InvestmentRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Valuation history
CREATE TABLE "Valuation" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "pricePerUnit" DECIMAL(65,30) NOT NULL,
    "effectiveDate" TIMESTAMP(3) NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "recordedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Valuation_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Valuation_companyId_effectiveDate_idx" ON "Valuation"("companyId", "effectiveDate");
ALTER TABLE "Valuation" ADD CONSTRAINT "Valuation_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Valuation" ADD CONSTRAINT "Valuation_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Audit trail of admin actions
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "details" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
