CREATE TYPE "public"."queue_status" AS ENUM('open', 'paused', 'closed');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('admin', 'receptionist', 'doctor');--> statement-breakpoint
CREATE TYPE "public"."token_status" AS ENUM('waiting', 'called', 'done', 'skipped', 'cancelled', 'no_show');--> statement-breakpoint
CREATE TABLE "clinics" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"address" text NOT NULL,
	"phone" text NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "doctors" (
	"id" serial PRIMARY KEY NOT NULL,
	"clinicId" integer NOT NULL,
	"userId" integer NOT NULL,
	"name" text NOT NULL,
	"specialization" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "queues" (
	"id" serial PRIMARY KEY NOT NULL,
	"clinicId" integer NOT NULL,
	"doctorId" integer NOT NULL,
	"queueDate" date NOT NULL,
	"status" "queue_status" DEFAULT 'open' NOT NULL,
	CONSTRAINT "queues_doctor_id_queue_date_unique" UNIQUE("doctorId","queueDate")
);
--> statement-breakpoint
CREATE TABLE "tokens" (
	"id" serial PRIMARY KEY NOT NULL,
	"publicId" uuid DEFAULT gen_random_uuid() NOT NULL,
	"queueId" integer NOT NULL,
	"tokenNumber" integer NOT NULL,
	"patientName" text NOT NULL,
	"patientPhone" text NOT NULL,
	"status" "token_status" DEFAULT 'waiting' NOT NULL,
	"isPriority" boolean DEFAULT false NOT NULL,
	"notifiedAt" timestamp with time zone,
	"calledAt" timestamp with time zone,
	"completedAt" timestamp with time zone,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tokens_publicId_unique" UNIQUE("publicId"),
	CONSTRAINT "tokens_queue_id_token_number_unique" UNIQUE("queueId","tokenNumber")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"clinicId" integer NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"passwordHash" text NOT NULL,
	"role" "role" NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "doctors" ADD CONSTRAINT "doctors_clinicId_clinics_id_fk" FOREIGN KEY ("clinicId") REFERENCES "public"."clinics"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "doctors" ADD CONSTRAINT "doctors_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "queues" ADD CONSTRAINT "queues_clinicId_clinics_id_fk" FOREIGN KEY ("clinicId") REFERENCES "public"."clinics"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "queues" ADD CONSTRAINT "queues_doctorId_doctors_id_fk" FOREIGN KEY ("doctorId") REFERENCES "public"."doctors"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tokens" ADD CONSTRAINT "tokens_queueId_queues_id_fk" FOREIGN KEY ("queueId") REFERENCES "public"."queues"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_clinicId_clinics_id_fk" FOREIGN KEY ("clinicId") REFERENCES "public"."clinics"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tokens_queue_status_number_idx" ON "tokens" USING btree ("queueId","status","tokenNumber");
