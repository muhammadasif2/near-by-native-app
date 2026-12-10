ALTER TABLE "businesses"
  ADD COLUMN "roadside_services" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "roadside_available" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "roadside_verified" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "comes_to_you" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "whatsapp" TEXT,
  ADD COLUMN "roadside_rate" TEXT;
