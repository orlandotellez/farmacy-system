CREATE TABLE "businesses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_stores" (
	"id" uuid PRIMARY KEY,
	"user_id" uuid NOT NULL,
	"store_id" uuid NOT NULL,
	"role" "ROLE" DEFAULT 'cajero'::"ROLE" NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "store" ADD COLUMN "business_id" uuid;--> statement-breakpoint
ALTER TABLE "store" ADD COLUMN "is_primary" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "store" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "idx_store_business_id" ON "store" ("business_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_store_business_name" ON "store" ("business_id","name");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_store_business_primary" ON "store" ("business_id") WHERE "is_primary" = true;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_user_stores_user_id_store_id" ON "user_stores" ("user_id","store_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_user_stores_user_id_default" ON "user_stores" ("user_id") WHERE "is_default" = true;--> statement-breakpoint
CREATE INDEX "idx_user_stores_store_id" ON "user_stores" ("store_id");--> statement-breakpoint
ALTER TABLE "store" ADD CONSTRAINT "store_business_id_businesses_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "user_stores" ADD CONSTRAINT "user_stores_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "user_stores" ADD CONSTRAINT "user_stores_store_id_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "store"("id") ON DELETE CASCADE;
--> statement-breakpoint
INSERT INTO "businesses" ("id", "name")
SELECT md5(s."id"::text)::uuid, s."name"
FROM "store" s
WHERE s."business_id" IS NULL
ON CONFLICT ("id") DO NOTHING;--> statement-breakpoint
UPDATE "store" s
SET "business_id" = md5(s."id"::text)::uuid
WHERE s."business_id" IS NULL;--> statement-breakpoint
UPDATE "store" s
SET "is_primary" = true
WHERE s."id" IN (
	SELECT DISTINCT ON (candidate."business_id") candidate."id"
	FROM "store" candidate
	WHERE NOT EXISTS (
		SELECT 1
		FROM "store" primary_store
		WHERE primary_store."business_id" = candidate."business_id"
			AND primary_store."is_primary" = true
	)
	ORDER BY candidate."business_id", candidate."created_at", candidate."id"
);--> statement-breakpoint
ALTER TABLE "store" ALTER COLUMN "business_id" SET NOT NULL;--> statement-breakpoint
INSERT INTO "user_stores" ("id", "user_id", "store_id", "role", "is_default")
SELECT md5(u."id"::text || ':' || u."store_id"::text)::uuid, u."id", u."store_id", u."role", true
FROM "users" u
WHERE u."store_id" IS NOT NULL
	AND NOT EXISTS (
		SELECT 1
		FROM "user_stores" us
		WHERE us."user_id" = u."id"
	)
ON CONFLICT ("id") DO NOTHING;
