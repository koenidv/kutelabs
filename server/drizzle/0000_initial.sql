CREATE TABLE "active_days" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "active_days_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"userId" varchar NOT NULL,
	"day" date NOT NULL
);
--> statement-breakpoint
CREATE TABLE "completed_challenges" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "completed_challenges_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"userId" varchar NOT NULL,
	"challengeId" varchar NOT NULL,
	"completedAt" date DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"clerkId" varchar PRIMARY KEY NOT NULL,
	"nickname" varchar,
	"createdAt" date DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "active_days" ADD CONSTRAINT "active_days_userId_users_clerkId_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("clerkId") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "completed_challenges" ADD CONSTRAINT "completed_challenges_userId_users_clerkId_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("clerkId") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "user_day_unique" ON "active_days" USING btree ("userId","day");--> statement-breakpoint
CREATE UNIQUE INDEX "user_challenge_unique" ON "completed_challenges" USING btree ("userId","challengeId");