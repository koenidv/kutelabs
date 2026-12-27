import "dotenv/config"
import { bool, cleanEnv, num, str } from "envalid"

export const env = cleanEnv(process.env, {
  PORT: str({ default: "3000" }),
  ENV: str({ choices: ["development", "undefined", "production"], default: "undefined" }),
  APP_ORIGIN: str({ default: "https://kutelabs.koeni.dev", devDefault: "http://localhost:4321" }),
  TRANSPILATION_BACKEND: str({ choices: ["KUTE", "PLAYGROUND"], default: "KUTE" }),
  TRANSPILE_REQUIRE_AUTH: bool({ default: true }),

  DATA_DIR: str({ default: __dirname + "/data" }),
  DATA_VOLUME_NAME: str({ default: undefined }),
  CACHE_ENABLED: bool({ default: true }),
  CACHE_TTL_HOURS: num({ default: 168 }),
  CACHE_MAX_ENTRIES: num({ default: 5000 }),
  TRANSPILER_NAME: str({ default: "kutelabs-transpiler" }),
  TRANSPILER_MEMORY: str({ default: "768m" }),
  TRANSPILER_MEMORY_SWAP: str({ default: undefined }),
  TRANSPILER_CPU: num({ default: undefined }),
  TRANSPILER_TIMEOUT: num({ default: 60000 }),
  TRANSPILER_GVISOR: bool({ default: true }),

  POSTHOG_API_KEY: str({ default: undefined }),
  POSTHOG_HOST: str({ default: "https://eu.i.posthog.com" }),
  POSTHOG_IDENTIFIER: str({ default: "local" }),
  SENTRY_DSN: str({ default: undefined }),

  DB_HOST: str({ default: "localhost" }),
  DB_PORT: num({ default: 5432 }),
  DB_USER: str({ default: "kutelabs" }),
  DB_PASSWORD: str({ default: "kutelabs" }),
  DB_NAME: str({ default: "kutelabs" }),
  DB_SSL: bool({ default: false }),

  /** Runs a database within the server, for development only */
  DB_EMBEDDED: bool({ default: false }),

  API_ORIGIN: str({ default: "https://api.kutelabs.koeni.dev", devDefault: "http://localhost:3000" }),
  /** Signs the sessions, e.g. from `openssl rand -base64 32` */
  AUTH_SECRET: str({ default: undefined }),
  GITHUB_CLIENT_ID: str({ default: undefined }),
  GITHUB_CLIENT_SECRET: str({ default: undefined }),
  GOOGLE_CLIENT_ID: str({ default: undefined }),
  GOOGLE_CLIENT_SECRET: str({ default: undefined }),
  /** Needed to reset passwords, e.g. smtps://user:password@smtp.example.com */
  SMTP_URL: str({ default: undefined }),
  MAIL_FROM: str({ default: "kutelabs <boozle@kutelabs.koeni.dev>" }),
})
