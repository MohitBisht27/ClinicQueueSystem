CREATE TYPE "public"."password_request_status" AS ENUM('pending', 'approved', 'completed', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."password_request_type" AS ENUM('change_permission', 'forgot_password');--> statement-breakpoint
CREATE TABLE "password_change_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"clinic_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"request_type" "password_request_type" NOT NULL,
	"status" "password_request_status" DEFAULT 'pending' NOT NULL,
	"reason" text,
	"reviewed_by_user_id" integer,
	"review_note" text,
	"approved_expires_at" timestamp with time zone,
	"reviewed_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "password_change_requests" ADD CONSTRAINT "password_change_requests_clinic_id_clinics_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."clinics"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "password_change_requests" ADD CONSTRAINT "password_change_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "password_change_requests" ADD CONSTRAINT "password_change_requests_reviewed_by_user_id_users_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "password_change_requests_clinic_status_idx" ON "password_change_requests" USING btree ("clinic_id","status");--> statement-breakpoint
CREATE INDEX "password_change_requests_user_status_idx" ON "password_change_requests" USING btree ("user_id","status");