-- Places imported from open data (Overture Maps). Replaced as a whole on each import.
CREATE TABLE "open_places" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category_slug" TEXT,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "geog" geography(Point, 4326) GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint("longitude", "latitude"), 4326)::geography) STORED,
    "address" TEXT,
    "city" TEXT,
    "country" TEXT NOT NULL,
    "postal_code" TEXT,
    "phone" TEXT,
    "website" TEXT,
    CONSTRAINT "open_places_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "open_places_geog_idx" ON "open_places" USING GIST ("geog");
CREATE INDEX "open_places_country_idx" ON "open_places" ("country");
