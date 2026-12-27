import { and, eq } from "drizzle-orm"
import { db } from "./drizzle"
import { completedChallenges, users } from "./schema"

/**
 * Users are normally created by the clerk webhook, but it can arrive late or never (local setups),
 * and progress rows need the user row because of the foreign key.
 */
export async function ensureUser(clerkId: string) {
  await db.insert(users).values({ clerkId }).onConflictDoNothing()
}

export async function deleteUser(clerkId: string) {
  // progress is removed by the cascading foreign keys
  await db.delete(users).where(eq(users.clerkId, clerkId))
}

export async function markCompleted(userId: string, challengeIds: string[]) {
  await ensureUser(userId)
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

export async function isCompleted(userId: string, challengeId: string): Promise<boolean> {
  const rows = await db
    .select({ challengeId: completedChallenges.challengeId })
    .from(completedChallenges)
    .where(
      and(eq(completedChallenges.userId, userId), eq(completedChallenges.challengeId, challengeId))
    )
  return rows.length > 0
}

export async function setNickname(userId: string, nickname: string) {
  await db
    .insert(users)
    .values({ clerkId: userId, nickname })
    .onConflictDoUpdate({ target: users.clerkId, set: { nickname } })
}

export async function getNickname(userId: string): Promise<string | null> {
  const rows = await db
    .select({ nickname: users.nickname })
    .from(users)
    .where(eq(users.clerkId, userId))
  return rows[0]?.nickname ?? null
}
