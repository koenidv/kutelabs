import { createHmac, timingSafeEqual } from "node:crypto"

export const TIMESTAMP_TOLERANCE_SECONDS = 5 * 60

export type SvixHeaders = {
  id: string | null | undefined
  timestamp: string | null | undefined
  signature: string | null | undefined
}

/**
 * Verifies a svix (Clerk) webhook, see https://docs.svix.com/receiving/verifying-payloads/how-manual
 * @param secret the signing secret, `whsec_` followed by a base64 key
 * @param rawBody the unparsed request body, any re-serialization would break the signature
 * @param now current time in ms, for testing
 */
export function verifySvixSignature(
  secret: string,
  headers: SvixHeaders,
  rawBody: string,
  now = Date.now()
): boolean {
  const { id, timestamp, signature } = headers
  if (!id || !timestamp || !signature) return false

  if (!/^\d+$/.test(timestamp)) return false
  const ageSeconds = Math.abs(now / 1000 - Number(timestamp))
  if (!(ageSeconds <= TIMESTAMP_TOLERANCE_SECONDS)) return false

  const key = new Uint8Array(
    Buffer.from(secret.startsWith("whsec_") ? secret.slice(6) : secret, "base64")
  )
  if (key.length === 0) return false
  const expected = new Uint8Array(
    createHmac("sha256", key).update(`${id}.${timestamp}.${rawBody}`).digest()
  )

  // the header holds several space separated signatures during secret rotation
  let valid = false
  for (const candidate of signature.split(" ")) {
    const [version, value] = candidate.split(",")
    if (version !== "v1" || !value) continue
    const actual = new Uint8Array(Buffer.from(value, "base64"))
    // compare all candidates, no early exit; length check first as timingSafeEqual throws otherwise
    if (actual.length === expected.length && timingSafeEqual(actual, expected)) valid = true
  }
  return valid
}
