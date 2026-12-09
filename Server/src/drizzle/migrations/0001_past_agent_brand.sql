CREATE TYPE "public"."token_source" AS ENUM('walk_in', 'appointment');--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "users_email_unique";--> statement-breakpoint
ALTER TABLE "queues" ADD COLUMN "lastTokenNumber" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
UPDATE "queues" AS q SET "lastTokenNumber" = COALESCE((SELECT MAX(t."tokenNumber") FROM "tokens" AS t WHERE t."queueId" = q."id"), 0);--> statement-breakpoint
ALTER TABLE "tokens" ADD COLUMN "source" "token_source" DEFAULT 'walk_in' NOT NULL;--> statement-breakpoint
CREATE INDEX "doctors_clinic_id_idx" ON "doctors" USING btree ("clinicId");--> statement-breakpoint
CREATE INDEX "queues_clinic_id_idx" ON "queues" USING btree ("clinicId");--> statement-breakpoint
CREATE INDEX "users_clinic_id_idx" ON "users" USING btree ("clinicId");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_lower_unique" ON "users" USING btree (lower("email"));--> statement-breakpoint
ALTER TABLE "doctors" ADD CONSTRAINT "doctors_userId_unique" UNIQUE("userId");--> statement-breakpoint
ALTER TABLE "tokens" ADD CONSTRAINT "tokens_token_number_positive_check" CHECK ("tokens"."tokenNumber" > 0);