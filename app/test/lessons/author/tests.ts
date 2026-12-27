/**
 * Builders for the test functions of lessons. Tests are stored as strings of JavaScript, so
 * these make sure they are consistent and always tell the learner what is off.
 *
 * Inside the body of a test, these are available:
 *   args        the arguments main was called with
 *   result      what main returned
 *   out         everything that was printed, one string per print (a print with several
 *               values joins them with spaces)
 *   code        the code that was executed (JavaScript, also for Kotlin lessons)
 * A test returns true when it passes, or a string that explains kindly what is off.
 * Always compare printed values as strings: Kotlin prints 2.0 where JavaScript prints 2.
 */
import type { TestCase, TestSet } from "./dsl"

const PRELUDE =
  "const out=(callbacks['console.log']?.getCalls()??[]).map(c=>c.map(String).join(' '));const code=executedCode;"

const js = (it: string) => JSON.stringify(it)

/** A test with a fully custom body. Return true or a message. */
export function check(description: string, body: string): TestCase {
  return {
    description,
    function: `({args,result,callbacks,executedCode})=>{${PRELUDE}${body}}`,
  }
}

type PrintMessages = {
  /** Nothing was printed */
  empty?: string
  /** Line `i` is different, can use `i`, `got` and `want` */
  wrong?: string
  /** Not enough lines */
  tooFew?: string
  /** Too many lines */
  tooMany?: string
}
/** Messages are JavaScript template literals, e.g. "`The countdown stopped at ${out[out.length-1]}.`" */
const lit = (it: string) => (it.startsWith("`") ? it : js(it))

/**
 * Everything printed must be exactly these lines, in this order. Capital letters, extra spaces and
 * a "." or "!" at the end of a line do not matter, unless `exact` is set (for code lessons).
 * @param expected a list of lines, or JavaScript source that produces one using `args`,
 *   e.g. { js: "[args[0] + 1]" }. May be empty: then nothing must be printed.
 */
export function prints(
  description: string,
  expected: (string | number | boolean)[] | { js: string },
  messages: PrintMessages = {},
  options: { exact?: boolean } = {}
): TestCase {
  const want = Array.isArray(expected) ? JSON.stringify(expected) : expected.js
  const norm = options.exact
    ? "const norm=s=>s;"
    : "const norm=s=>String(s).trim().toLowerCase().replace(/\\s+/g,' ').replace(/[.!?]+$/,'');"
  return check(
    description,
    `const want=(${want}).map(String);${norm}` +
      `if(want.length>0&&out.length===0)return ${lit(messages.empty ?? "Nothing was printed yet. Use a print block, then run again.")};` +
      `for(let i=0;i<want.length;i++){if(i>=out.length)return ${lit(messages.tooFew ?? "`Only ${out.length} of ${want.length} lines were printed. Line ${out.length+1} is still missing.`")};` +
      `if(norm(out[i])!==norm(want[i])){const got=out[i];return ${lit(messages.wrong ?? '`Line ${i+1} says "${got}", but it should say "${want[i]}".`')}}}` +
      `if(out.length>want.length)return ${lit(messages.tooMany ?? "`${out.length} lines were printed, but only ${want.length} are needed. Is something printed twice?`")};` +
      `return true;`
  )
}

/**
 * The result of main must be this value
 * @param expected JavaScript source using `args`
 */
export function returns(
  description: string,
  expected: { js: string },
  messages: { none?: string; wrong?: string } = {}
): TestCase {
  return check(
    description,
    `const want=${expected.js};` +
      `if(result===undefined||result===null)return ${lit(messages.none ?? "Nothing came back yet. Connect a block to the return slot at the bottom of main.")};` +
      `if(String(result)!==String(want)){const got=result;return ${lit(messages.wrong ?? "`It gave back ${got}, but it should be ${want}.`")}}` +
      `return true;`
  )
}

/** The executed code must (not) match a pattern, for lessons about one particular block */
export function usesCode(description: string, pattern: RegExp, message: string): TestCase {
  return check(description, `if(!${pattern.toString()}.test(code))return ${lit(message)};return true;`)
}

/** Tests that are given the same arguments */
export function suite(args: any[][], run: Record<string, TestCase>): TestSet {
  return { args, run }
}

/** For lessons where running the code is the whole point */
export const justRun = (description = "Run the code"): TestSet => ({
  args: [[]],
  run: { run: { description, function: "()=>true" } },
})
