/**
 * Block ids are random, which would make every transpilation request unique and uncacheable.
 * Marking calls look like markBlock("<id>"), only the ids inside those calls are replaced.
 */
const markBlockCall = /(markBlock\(")([^"\\\n]+)("\))/g

/**
 * Replaces all block ids in block marking calls (markBlock("id")) with a numbered placeholder.
 * This enables caching despite randomly generated block ids.
 * @param code The code to standardize block ids in.
 * @returns The standardized code and a map of the original block ids to their standardized block ids.
 */
export function standardizeBlockIds(code: string): { code: string; ids: Map<string, string> } {
  // user code could already contain the placeholder, which would then be restored incorrectly
  let prefix = "__block"
  while (code.includes(prefix)) prefix += "_"

  const ids = new Map<string, string>()
  const standardized = code.replace(markBlockCall, (_, open: string, id: string, close: string) => {
    let newId = ids.get(id)
    if (newId === undefined) {
      newId = `${prefix}${ids.size + 1}`
      ids.set(id, newId)
    }
    return open + newId + close
  })
  return { code: standardized, ids }
}

/**
 * Restores the original block ids from a block-id standardized code.
 * @param code Code with standardized block ids.
 * @param ids The map of original block ids to standardized block ids.
 * @returns The code with the original block ids restored.
 */
export function restoreBlockIds(code: string, ids: Map<string, string>): string {
  if (ids.size === 0) return code
  const originals = new Map<string, string>()
  for (const [original, standardized] of ids) originals.set(standardized, original)

  // single pass, so that __block1 never matches inside __block10 and restored ids are not rescanned
  const placeholders = [...originals.keys()]
    .sort((a, b) => b.length - a.length)
    .map(it => it.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  const matcher = new RegExp(placeholders.join("|"), "g")
  return code.replace(matcher, match => originals.get(match) ?? match)
}
