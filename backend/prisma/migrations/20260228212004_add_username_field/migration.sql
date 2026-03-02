-- AlterTable
-- Add username column with default value based on phone for existing users
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "username" TEXT;

-- Update existing users to use phone as username
UPDATE "users" SET "username" = 'user_' || "phone" WHERE "username" IS NULL;

-- Now make username NOT NULL
ALTER TABLE "users" ALTER COLUMN "username" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "users_username_key" ON "users"("username");
