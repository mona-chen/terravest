-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'ERROR';

-- DropForeignKey
ALTER TABLE "Message" DROP CONSTRAINT "Message_recipientId_fkey";

-- AlterTable
ALTER TABLE "Document" ADD COLUMN     "mimeType" TEXT,
ADD COLUMN     "sha256" TEXT,
ADD COLUMN     "sizeBytes" INTEGER,
ALTER COLUMN "url" SET DEFAULT '';

-- AlterTable
ALTER TABLE "Message" ADD COLUMN     "conversationId" TEXT,
ADD COLUMN     "fromTeam" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "recipientId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "link" TEXT;

-- CreateTable
CREATE TABLE "DocumentBlob" (
    "documentId" TEXT NOT NULL,
    "content" BYTEA NOT NULL,

    CONSTRAINT "DocumentBlob_pkey" PRIMARY KEY ("documentId")
);

-- CreateTable
CREATE TABLE "Conversation" (
    "id" TEXT NOT NULL,
    "investorId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "lastMessageAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Conversation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Conversation_investorId_lastMessageAt_idx" ON "Conversation"("investorId", "lastMessageAt");

-- CreateIndex
CREATE INDEX "Conversation_lastMessageAt_idx" ON "Conversation"("lastMessageAt");

-- CreateIndex
CREATE INDEX "Message_conversationId_createdAt_idx" ON "Message"("conversationId", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_userId_read_createdAt_idx" ON "Notification"("userId", "read", "createdAt");

-- AddForeignKey
ALTER TABLE "DocumentBlob" ADD CONSTRAINT "DocumentBlob_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_investorId_fkey" FOREIGN KEY ("investorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Backfill: put each message sent before conversations existed into its own
-- conversation with the investor involved, so it shows in both inboxes.
UPDATE "Message" m SET "fromTeam" = TRUE
FROM "User" s WHERE s."id" = m."senderId" AND s."role" = 'ADMIN';

CREATE TEMP TABLE "_message_conversation" ON COMMIT DROP AS
SELECT m."id" AS "messageId",
       gen_random_uuid()::text AS "conversationId",
       CASE WHEN m."fromTeam" THEN m."recipientId" ELSE m."senderId" END AS "investorId",
       COALESCE(NULLIF(m."subject", ''), 'Message') AS "subject",
       m."createdAt"
FROM "Message" m
WHERE m."conversationId" IS NULL
  AND (CASE WHEN m."fromTeam" THEN m."recipientId" ELSE m."senderId" END) IS NOT NULL;

INSERT INTO "Conversation" ("id", "investorId", "subject", "lastMessageAt", "createdAt")
SELECT "conversationId", "investorId", "subject", "createdAt", "createdAt" FROM "_message_conversation";

UPDATE "Message" m SET "conversationId" = t."conversationId"
FROM "_message_conversation" t WHERE t."messageId" = m."id";
