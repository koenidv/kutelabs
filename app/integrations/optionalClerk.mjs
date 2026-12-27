import clerk from "@clerk/astro"

/**
 * Clerk makes all components wait until it has loaded, and none of them ever starts if that fails, e.g. because it's
 * blocked by the browser. Lessons don't need an account, so this lets Clerk load in the background instead.
 * @param {Parameters<typeof clerk>[0]} options
 * @returns {import("astro").AstroIntegration}
 */
export default function optionalClerk(options) {
  const integration = clerk(options)
  const setup = integration.hooks["astro:config:setup"]
  return {
    ...integration,
    hooks: {
      ...integration.hooks,
      "astro:config:setup": params =>
        setup?.({
          ...params,
          injectScript: (stage, code) => params.injectScript(stage, loadInBackground(code)),
        }),
    },
  }
}

const START = /await runInjectionScript\((.*)\);/g

/** @param {string} code */
function loadInBackground(code) {
  if (code.search(START) < 0)
    throw new Error("Clerk's start script has changed, please check if optionalClerk is still needed")
  return code.replace(
    START,
    (_, options) =>
      `runInjectionScript(${options}).catch(e => console.warn("Signing in is not available", e));`
  )
}
