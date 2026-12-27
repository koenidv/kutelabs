type Scope = "statements" | "declarations" | "group"

/** Lines that continue the expression of the previous line */
const CONTINUES =
  /^(\.|\?\.|\?:|&&|\|\||[+\-*/%]=? |==|!=|<|>|->|=|,|:|\)|\]|\}|else\b|catch\b|finally\b|as\b|in\b|is\b|\{)/
/** Lines whose expression is continued in the next line */
const UNFINISHED = /(\.|\?:|&&|\|\||[+\-*/%=<>,:(\[]|\belse|\breturn|\bin|\bis|\bas)$/
/** Control flow without braces, the next line belongs to it */
const HEADER = /^(\}?\s*else\s+)?(if|for|while)\s*\(.*\)$/
const DECLARATION = /\b(class|interface|object)\b[^=]*$/

/**
 * Finds the lines (starting with 0) where a new statement starts within a function, so other statements can be inserted before.
 * This is no parser: when in doubt, a line is left out.
 */
export function findStatementLines(code: string): Set<number> {
  const found = new Set<number>()
  const scopes: Scope[] = []
  let previous = "" // last line of code, without comments and texts
  let commentDepth = 0
  let inRawString = false

  code.split("\n").forEach((line, index) => {
    const startsInside = commentDepth > 0 || inRawString
    const scope = scopes.at(-1)
    let text = "" // what remains without comments and the content of texts

    let i = 0
    while (i < line.length) {
      const rest = line.slice(i)
      if (inRawString) {
        if (!rest.startsWith('"""')) i++
        else {
          inRawString = false
          text += '""'
          i += 3
        }
      } else if (rest.startsWith("/*")) {
        commentDepth++
        i += 2
      } else if (commentDepth > 0) {
        const closes = rest.startsWith("*/")
        if (closes) commentDepth--
        i += closes ? 2 : 1
      } else if (rest.startsWith("//")) {
        break
      } else if (rest.startsWith('"""')) {
        inRawString = true
        i += 3
      } else if (line[i] === '"' || line[i] === "'") {
        i = endOfString(line, i)
        text += '""'
      } else {
        const char = line[i]!
        if (char === "(" || char === "[") scopes.push("group")
        else if (char === "{") scopes.push(scopeOf(text, previous))
        else if (char === ")" || char === "]" || char === "}") scopes.pop()
        text += char
        i++
      }
    }

    const trimmed = text.trim()
    if (trimmed.length === 0) return
    const isStatement =
      !startsInside &&
      scope === "statements" &&
      !CONTINUES.test(trimmed) &&
      !UNFINISHED.test(previous) &&
      !HEADER.test(previous) &&
      !trimmed.startsWith("@")
    if (isStatement) found.add(index)
    previous = trimmed
  })
  return found
}

/** What an opening brace contains, depending on the text before */
function scopeOf(text: string, previousLine: string): Scope {
  const before = text.trim() || previousLine
  if (DECLARATION.test(before)) return "declarations"
  if (/\bwhen\s*(\([^{}]*\))?$/.test(before)) return "group"
  return "statements"
}

/** Position after the end of a text; templates can contain other texts */
function endOfString(line: string, start: number): number {
  const quote = line[start]
  let i = start + 1
  while (i < line.length) {
    if (line[i] === "\\") i += 2
    else if (line[i] === quote) return i + 1
    else if (quote === '"' && line.startsWith("${", i)) {
      let depth = 1
      i += 2
      while (i < line.length && depth > 0) {
        if (line[i] === '"') i = endOfString(line, i)
        else {
          if (line[i] === "{") depth++
          if (line[i] === "}") depth--
          i++
        }
      }
    } else i++
  }
  return i
}
