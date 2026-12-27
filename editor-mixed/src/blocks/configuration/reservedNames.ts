/** Names that can't be used for variables or functions, because they mean something in Kotlin, JavaScript or the environment */
const RESERVED = new Set(
  [
    // kotlin
    "as break class continue do else false for fun if in interface is null object package return super this throw true try typealias typeof val var when while",
    // javascript
    "arguments async await case catch const debugger default delete enum eval export extends finally function implements import instanceof let new private protected public static switch void with yield undefined NaN Infinity",
    // environment
    "console println print listOf Math Promise requestWait markBlock nextStep asPromise kute minOf maxOf mutableListOf repeat setUsername confetti",
  ].flatMap(it => it.split(" "))
)

export function isReservedName(name: string): boolean {
  return RESERVED.has(name)
}

export function isValidName(name: string): boolean {
  return /^[a-zA-Z_][a-zA-Z0-9_]{0,29}$/.test(name) && !isReservedName(name)
}

/** Turns any text into a valid name, as close to the original as possible */
export function toValidName(name: string, fallback: string): string {
  const cleaned = name
    .trim()
    .replace(/[\s-]+(\w)/g, (_, char: string) => char.toUpperCase()) // "my name" -> "myName"
    .replace(/[^a-zA-Z0-9_]/g, "")
    .replace(/^\d+/, "")
    .substring(0, 27)
  if (!cleaned) return fallback
  return isReservedName(cleaned) ? `my${cleaned[0].toUpperCase()}${cleaned.slice(1)}` : cleaned
}
