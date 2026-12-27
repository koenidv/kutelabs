export const MAX_CHALLENGE_ID_LENGTH = 200
export const MAX_BULK_CHALLENGES = 2000

export function parseChallengeId(value: unknown): string | null {
  if (typeof value !== "string") return null
  const id = value.trim()
  return id.length > 0 && id.length <= MAX_CHALLENGE_ID_LENGTH ? id : null
}

/**
 * @returns deduplicated ids, or null if the input is not a list of valid ids. An empty list is valid.
 */
export function parseChallengeIds(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length > MAX_BULK_CHALLENGES) return null
  const ids = new Set<string>()
  for (const entry of value) {
    const id = parseChallengeId(entry)
    if (id === null) return null
    ids.add(id)
  }
  return [...ids]
}
