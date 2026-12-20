ALTER TABLE "PaymentConfiguration" ADD COLUMN "paymentApproverId" TEXT;
UPDATE "PaymentConfiguration" SET "paymentApproverId" = "approvedById" WHERE "approvedById" IS NOT NULL;
UPDATE "PaymentConfiguration" SET "paymentApproverId" = "createdById" WHERE "paymentApproverId" IS NULL;
ALTER TABLE "PaymentConfiguration" ALTER COLUMN "paymentApproverId" SET NOT NULL;
ALTER TABLE "PaymentConfiguration" ADD CONSTRAINT "PaymentConfiguration_paymentApproverId_fkey" FOREIGN KEY ("paymentApproverId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
