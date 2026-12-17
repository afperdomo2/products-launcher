-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'CUSTOMER');

-- AlterTable
ALTER TABLE "users" ADD COLUMN "role" "Role" NOT NULL DEFAULT 'CUSTOMER';

-- Backfill: el antiguo usuario del sistema pasa a ser administrador
UPDATE "users" SET "role" = 'ADMIN' WHERE "is_system_user" = true;

-- AlterTable
ALTER TABLE "users" DROP COLUMN "is_system_user";
