ALTER TABLE "businesses" DROP CONSTRAINT "businesses_owner_id_fkey";
DROP INDEX "businesses_owner_id_idx";
ALTER TABLE "businesses" DROP COLUMN "owner_id";
ALTER TABLE "businesses" ADD COLUMN "manage_key_hash" TEXT;
CREATE UNIQUE INDEX "businesses_manage_key_hash_key" ON "businesses"("manage_key_hash");
