import { eq } from "drizzle-orm"
import { db } from "./drizzle"
import { completedChallenges } from "./schema"

export async function markCompleted(userId: string, challengeIds: string[]) {
  if (challengeIds.length === 0) return
  await db
    .insert(completedChallenges)
    .values(challengeIds.map(challengeId => ({ userId, challengeId })))
    .onConflictDoNothing()
}

export async function listCompleted(userId: string): Promise<string[]> {
  const rows = await db
    .select({ challengeId: completedChallenges.challengeId })
    .from(completedChallenges)
    .where(eq(completedChallenges.userId, userId))
  return rows.map(it => it.challengeId)
}
