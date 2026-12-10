ALTER TABLE "businesses" ADD COLUMN "owner_id" UUID;
CREATE INDEX "businesses_owner_id_idx" ON "businesses"("owner_id");
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_owner_id_fkey"
  FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
