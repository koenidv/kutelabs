import { describe, expect, test } from "bun:test"
import { findStatementLines } from "../src/execution/findStatementLines"
import { KotlinPreprocessor } from "../src/execution/KotlinPreprocessor"

/** Lines marked with a trailing `//!` are expected to be found */
function check(code: string) {
  const lines = code.trim().split("\n")
  const expected = lines.flatMap((line, index) => (line.endsWith("//!") ? [index] : []))
  expect([...findStatementLines(lines.map(it => it.replace("//!", "")).join("\n"))]).toEqual(
    expected
  )
}

describe("findStatementLines", () => {
  test("statements in functions, not declarations", () =>
    check(`
import kotlin.math.abs
val top = 3
fun main() {
  val a = 1 //!
  println(a) //!
}`))

  test("declarations after an else branch stay untouched", () =>
    check(`
fun a() {
  if (x) { //!
    y() //!
  } else {
    z() //!
  }
  w() //!
}
fun f(x: Int) = x * 2
val top = 3`))

  test("braces on one line", () =>
    check(`
fun a() { if (x) { y() } else { z() } }
fun f(x: Int) = x * 2
val top = 3`))

  test("expressions over multiple lines", () =>
    check(`
fun main() {
  val list = listOf( //!
    1,
    2
  )
  list //!
    .map { it * 2 }
    .filter { it > 2 }
  val sum = 1 + //!
    2
  val b = //!
    3
}`))

  test("when branches", () =>
    check(`
fun main() {
  when (x) { //!
    1 -> println("one")
    2 -> {
      println("two") //!
    }
    else -> println("else")
  }
  val y = when { //!
    x > 1 -> 2
    else -> 3
  }
}`))

  test("control flow without braces keeps its body", () =>
    check(`
fun main() {
  if (a > (b + 1)) //!
    println("yes")
  else
    println("no")
  for (i in 1..3) //!
    println(i)
  println("done") //!
}`))

  test("braces in texts and comments are ignored", () =>
    check(`
fun main() {
  println("{ \\" {") //!
  // }
  /* }
  println("no")
  */
  println("\${if (a) "}" else "{"}") //!
  val raw = """ //!
    }
  """
  println('{') //!
}
val top = 3`))

  test("bodies of classes", () =>
    check(`
class Frog(val name: String) {
  val legs = 4
  fun croak() {
    println(name) //!
  }
}`))
})

test("KotlinPreprocessor reports lines before they are executed", () => {
  const { code } = new KotlinPreprocessor().preprocess(
    "fun main() {\n  println(1)\n}\nval top = 3",
    {} as any
  )
  expect(code).toBe(
    "@JsExport\nfun main() {\n__lineExecutingCallback(2)\nprintln(1)\n}\nval top = 3"
  )
})
