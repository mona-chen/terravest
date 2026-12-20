CREATE TYPE "EligibilityStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
ALTER TABLE "Investor" ADD COLUMN "eligibilityStatus" "EligibilityStatus" NOT NULL DEFAULT 'PENDING';
ALTER TABLE "Investor" ADD COLUMN "eligibilityReviewedAt" TIMESTAMP(3);
ALTER TABLE "Investor" ADD COLUMN "eligibilityReviewedById" TEXT;
ALTER TABLE "Investor" ADD COLUMN "eligibilityEvidenceRef" TEXT;

CREATE TABLE "EligibilityReview" (
  "id" TEXT NOT NULL,
  "investorId" TEXT NOT NULL,
  "reviewerId" TEXT NOT NULL,
  "decision" "EligibilityStatus" NOT NULL,
  "evidenceReference" TEXT NOT NULL,
  "note" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EligibilityReview_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "EligibilityReview_investorId_createdAt_idx" ON "EligibilityReview"("investorId", "createdAt");
ALTER TABLE "EligibilityReview" ADD CONSTRAINT "EligibilityReview_investorId_fkey" FOREIGN KEY ("investorId") REFERENCES "Investor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "EligibilityReview" ADD CONSTRAINT "EligibilityReview_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
