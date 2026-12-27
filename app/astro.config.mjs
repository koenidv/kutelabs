// @ts-check
import netlify from "@astrojs/netlify";
import svelte from "@astrojs/svelte";
import tailwind from "@astrojs/tailwind";
import sentry from "@sentry/astro";
import compress from "astro-compress";
import icon from "astro-icon";
import { defineConfig, envField } from "astro/config";
import markdownIntegration from '@astropub/md'

// Sentry is only set up when a DSN is configured
const sentryDsn = process.env["PUBLIC_SENTRY_DSN"]

// https://astro.build/config
export default defineConfig({
  integrations: [...(sentryDsn ? [sentry({
    dsn: sentryDsn,
    // uploading source maps needs a token; without one the build must not fail
    sourceMapsUploadOptions: {
      enabled: Boolean(process.env["SECRET_SENTRY_AUTH_TOKEN"]),
      project: "kutelabs-astro",
      authToken: process.env["SECRET_SENTRY_AUTH_TOKEN"],
    },
  })] : []), tailwind(), icon(), svelte(), markdownIntegration(), compress()],
  output: "static",
  // builds and checks would otherwise break a running dev server, as they'd replace its files
  vite: { cacheDir: `node_modules/.vite-${process.argv[2] ?? "dev"}` },
  devToolbar: { enabled: false },
  adapter: netlify({
    imageCDN: true,
  }),
  compressHTML: true,
  publicDir: "public",
  srcDir: "src",
  site: "https://kutelabs.koeni.dev",
  env: {
    schema: {
      PUBLIC_API_BASE_URL: envField.string({ context: "client", access: "public", optional: false, default: "https://api.kutelabs.koeni.dev", url: true }),
      PUBLIC_POSTHOG_API_KEY: envField.string({ context: "client", access: "public", optional: true, startsWith: "phc_" }),
      PUBLIC_SENTRY_DSN: envField.string({ context: "client", access: "public", optional: true, url: true, includes: "sentry.io" }),
      SECRET_SENTRY_AUTH_TOKEN: envField.string({ context: "server", access: "secret", optional: true, startsWith: "sntrys_" }),
      PUBLIC_TRANSPILE_REQUIRE_AUTH: envField.boolean({ context: "client", access: "public", optional: false, default: true }),
    }
  },
  markdown: {
    syntaxHighlight: "prism"
  },
  prefetch: {
    defaultStrategy: "viewport",
  },
  experimental: {
    clientPrerender: true,
    svg: true,
  }
})