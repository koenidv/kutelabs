export type KotlinToken = { type: "keyword" | "string" | "number-literal" | "call" | "plain"; text: string }

const KEYWORDS =
  "fun|val|var|if|else|while|for|in|repeat|return|break|continue|true|false|when|is|null|class|until|downTo|step"
const TOKEN = new RegExp(
  `("(?:\\\\.|[^"\\\\])*")|\\b(${KEYWORDS})\\b|\\b(\\d+(?:\\.\\d+)?)\\b|\\b([A-Za-z]\\w*)(?=\\()|(___)`,
  "g"
)
const TYPES = [undefined, "string", "keyword", "number-literal", "call", "plain"] as const

/** Splits a line of Kotlin into parts with different colors. This is only as exact as beginner programs need it. */
export function tokenizeKotlin(line: string): KotlinToken[] {
  const tokens: KotlinToken[] = []
  let end = 0
  for (const match of line.matchAll(TOKEN)) {
    if (match.index > end) tokens.push({ type: "plain", text: line.slice(end, match.index) })
    const group = match.slice(1).findIndex(it => it !== undefined) + 1
    tokens.push({ type: TYPES[group]!, text: match[0] })
    end = match.index + match[0].length
  }
  if (end < line.length) tokens.push({ type: "plain", text: line.slice(end) })
  return tokens
}
