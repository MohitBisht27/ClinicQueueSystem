CREATE TYPE "public"."visit_request_status" AS ENUM('pending', 'assigned', 'cancelled');--> statement-breakpoint
ALTER TYPE "public"."audit_category" ADD VALUE 'schedule';--> statement-breakpoint
ALTER TYPE "public"."audit_category" ADD VALUE 'visit_request';--> statement-breakpoint
CREATE TABLE "doctor_schedules" (
	"id" serial PRIMARY KEY NOT NULL,
	"clinic_id" integer NOT NULL,
	"doctor_id" integer NOT NULL,
	"day_of_week" integer NOT NULL,
	"start_time" text NOT NULL,
	"end_time" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "doctor_schedules_doctor_day_unique" UNIQUE("doctor_id","day_of_week"),
	CONSTRAINT "doctor_schedules_day_check" CHECK ("doctor_schedules"."day_of_week" >= 0 and "doctor_schedules"."day_of_week" <= 6)
);
--> statement-breakpoint
CREATE TABLE "visit_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"public_id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"clinic_id" integer NOT NULL,
	"patient_name" text NOT NULL,
	"patient_phone" text NOT NULL,
	"patient_email" text,
	"reason" text NOT NULL,
	"preferred_doctor_id" integer,
	"status" "visit_request_status" DEFAULT 'pending' NOT NULL,
	"assigned_doctor_id" integer,
	"assigned_queue_id" integer,
	"assigned_token_public_id" uuid,
	"assigned_token_number" integer,
	"assigned_by_user_id" integer,
	"assigned_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "visit_requests_publicId_unique" UNIQUE("public_id")
);
--> statement-breakpoint
ALTER TABLE "clinics" ADD COLUMN "public_id" uuid DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "doctor_schedules" ADD CONSTRAINT "doctor_schedules_clinic_id_clinics_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."clinics"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctor_schedules" ADD CONSTRAINT "doctor_schedules_doctor_id_doctors_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctors"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_requests" ADD CONSTRAINT "visit_requests_clinic_id_clinics_id_fk" FOREIGN KEY ("clinic_id") REFERENCES "public"."clinics"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_requests" ADD CONSTRAINT "visit_requests_preferred_doctor_id_doctors_id_fk" FOREIGN KEY ("preferred_doctor_id") REFERENCES "public"."doctors"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_requests" ADD CONSTRAINT "visit_requests_assigned_doctor_id_doctors_id_fk" FOREIGN KEY ("assigned_doctor_id") REFERENCES "public"."doctors"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_requests" ADD CONSTRAINT "visit_requests_assigned_queue_id_queues_id_fk" FOREIGN KEY ("assigned_queue_id") REFERENCES "public"."queues"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_requests" ADD CONSTRAINT "visit_requests_assigned_by_user_id_users_id_fk" FOREIGN KEY ("assigned_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "doctor_schedules_clinic_idx" ON "doctor_schedules" USING btree ("clinic_id");--> statement-breakpoint
CREATE INDEX "visit_requests_clinic_status_idx" ON "visit_requests" USING btree ("clinic_id","status","created_at");--> statement-breakpoint
ALTER TABLE "clinics" ADD CONSTRAINT "clinics_publicId_unique" UNIQUE("public_id");