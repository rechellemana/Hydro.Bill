CREATE TABLE "bill_history" (
	"id" serial PRIMARY KEY,
	"user_id" text NOT NULL,
	"month" text NOT NULL,
	"customer_type" text NOT NULL,
	"usage" double precision NOT NULL,
	"bill" double precision NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "bill_history_user_created_idx" ON "bill_history" ("user_id","created_at");