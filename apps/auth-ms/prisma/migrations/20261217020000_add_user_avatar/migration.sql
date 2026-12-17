-- CreateEnum
CREATE TYPE "AvatarStatus" AS ENUM ('PROCESSING', 'READY');

-- AlterTable
ALTER TABLE "users"
ADD COLUMN "avatar_id" UUID,
ADD COLUMN "avatar_key" TEXT,
ADD COLUMN "avatar_original_key" TEXT,
ADD COLUMN "avatar_status" "AvatarStatus";

-- CreateIndex
CREATE UNIQUE INDEX "users_avatar_id_key" ON "users"("avatar_id");
