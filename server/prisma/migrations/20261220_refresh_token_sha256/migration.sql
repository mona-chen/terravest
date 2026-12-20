-- Refresh tokens are now stored as SHA-256 hashes and looked up directly.
-- Rows hashed with the old bcrypt scheme can never match, so remove them.
-- Every user signs in again once after this migration.
DELETE FROM "RefreshToken";

-- CreateIndex
CREATE UNIQUE INDEX "RefreshToken_token_key" ON "RefreshToken"("token");
