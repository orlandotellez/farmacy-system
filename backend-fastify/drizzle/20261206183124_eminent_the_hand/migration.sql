ALTER TABLE "supplier" ADD COLUMN "business_id" uuid;--> statement-breakpoint
ALTER TABLE "client" ADD COLUMN "business_id" uuid;--> statement-breakpoint
ALTER TABLE "store" ALTER COLUMN "business_id" SET NOT NULL;--> statement-breakpoint
CREATE INDEX "idx_supplier_business_id" ON "supplier" ("business_id");--> statement-breakpoint
CREATE INDEX "idx_supplier_business_deleted_at" ON "supplier" ("business_id","deleted_at");--> statement-breakpoint
CREATE INDEX "idx_supplier_business_name" ON "supplier" ("business_id","name");--> statement-breakpoint
CREATE INDEX "idx_client_business_id" ON "client" ("business_id");--> statement-breakpoint
CREATE INDEX "idx_client_business_deleted_at" ON "client" ("business_id","deleted_at");--> statement-breakpoint
CREATE INDEX "idx_client_business_full_name" ON "client" ("business_id","full_name");--> statement-breakpoint
ALTER TABLE "supplier" ADD CONSTRAINT "supplier_business_id_businesses_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "client" ADD CONSTRAINT "client_business_id_businesses_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT;--> statement-breakpoint
UPDATE "client" c SET "business_id" = s."business_id" FROM "store" s WHERE c."store_id" = s."id";--> statement-breakpoint
UPDATE "supplier" s SET "business_id" = st."business_id" FROM "store" st WHERE s."store_id" = st."id";
