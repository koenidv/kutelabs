ALTER TABLE "active_days" DROP CONSTRAINT "active_days_userId_users_clerkId_fk";
--> statement-breakpoint
ALTER TABLE "completed_challenges" DROP CONSTRAINT "completed_challenges_userId_users_clerkId_fk";
--> statement-breakpoint
ALTER TABLE "active_days" ADD CONSTRAINT "active_days_userId_users_clerkId_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("clerkId") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "completed_challenges" ADD CONSTRAINT "completed_challenges_userId_users_clerkId_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("clerkId") ON DELETE cascade ON UPDATE no action;