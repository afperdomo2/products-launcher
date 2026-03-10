-- AlterTable
ALTER TABLE "orders" ADD COLUMN "user_id" TEXT NOT NULL DEFAULT 'default-user';

-- CreateIndex
CREATE INDEX "orders_user_id_idx" ON "orders"("user_id");
