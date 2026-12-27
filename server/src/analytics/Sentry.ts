import * as Sentry from "@sentry/bun"
import { env } from "../env"

// Without a DSN, Sentry stays off instead of sending to a default or erroring.
if (env.SENTRY_DSN) {
  Sentry.init({
    dsn: env.SENTRY_DSN,
    tracesSampleRate: 1.0,
  })
} else {
  console.info("SENTRY_DSN is not set, error reporting is disabled")
}
