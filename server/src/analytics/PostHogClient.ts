import { PostHog } from "posthog-node"
import { env } from "../env"

/** The subset of PostHog that the server uses. */
export interface Analytics {
  capture: PostHog["capture"]
}

const noopAnalytics: Analytics = { capture: () => {} }

/**
 * Analytics are optional: without an API key, events are dropped.
 * Otherwise posthog-node throws on construction, which would keep dependent routes from loading.
 */
export function createAnalytics(apiKey: string | undefined, host: string): Analytics {
  if (!apiKey) {
    console.info("POSTHOG_API_KEY is not set, analytics are disabled")
    return noopAnalytics
  }
  return new PostHog(apiKey, { host, disableGeoip: true })
}

export const posthog = createAnalytics(env.POSTHOG_API_KEY, env.POSTHOG_HOST)
