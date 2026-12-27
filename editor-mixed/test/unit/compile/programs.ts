import {
  call, compare, create, forEach, forRange, fun, loopWhile, math, op, print, repeat, set, steps, value, variable, when,
} from "./program"

const v = variable

type Program = { name: string; blocks: any[]; prints: any[]; kotlin: string }

/** Programs with their expected output and Kotlin code, used to test all compilers */
export const programs: Program[] = [
  {
    name: "text is never interpreted as code",
    blocks: [fun("main", print(value('a "b" \\n ${1} $x `')))],
    prints: ['a "b" \\n ${1} $x `'],
    kotlin: 'fun main() {\n    println("a \\"b\\" \\\\n \\${1} \\$x `")\n}',
  },
  {
    name: "while loop with += and a step after it",
    blocks: [
      fun("main", steps(
        create("i", "int", value(0)),
        loopWhile(compare(v("i"), "<", value(3)), steps(print(v("i")), set("i", value(1), "+="))),
        print(value("done"))
      )),
    ],
    prints: [0, 1, 2, "done"],
    kotlin: `fun main() {
    var i: Int = 0
    while (i < 3) {
        println(i)
        i += 1
    }
    println("done")
}`,
  },
  {
    name: "nested repeat",
    blocks: [fun("main", repeat(value(2), steps(print(value("a")), repeat(value(2), print(value("b"))))))],
    prints: ["a", "b", "b", "a", "b", "b"],
    kotlin: `fun main() {
    repeat(2) {
        println("a")
        repeat(2) {
            println("b")
        }
    }
}`,
  },
  {
    name: "repeat with break",
    blocks: [fun("main", repeat(value(3), steps(print(value("a")), when(value(true), op("Break")))))],
    prints: ["a"],
    kotlin: `fun main() {
    for (round in 1..3) {
        println("a")
        if (true) {
            break
        }
    }
}`,
  },
  {
    name: "for range with continue and else if",
    blocks: [
      fun("main", forRange("n", value(1), math(value(2), "*", value(3)), steps(
        when(compare(math(v("n"), "%", value(2)), "==", value(0)), op("Continue")),
        when(
          compare(v("n"), "==", value(1)),
          print(value("one")),
          when(compare(v("n"), "==", value(3)), print(value("three")), print(v("n")))
        )
      ))),
    ],
    prints: ["one", "three", 5],
    kotlin: `fun main() {
    for (n in 1..2 * 3) {
        if (n % 2 == 0) {
            continue
        }
        if (n == 1) {
            println("one")
        } else if (n == 3) {
            println("three")
        } else {
            println(n)
        }
    }
}`,
  },
  {
    name: "changing and going through a list",
    blocks: [
      fun("main", steps(
        create("list", "dynamic", value([1, 2, 3]), false),
        op("ListAdd", v("list"), value(4)),
        op("ListSet", v("list"), value(0), value(9)),
        op("ListRemoveAt", v("list"), value(1)),
        forEach("item", v("list"), print(math(v("item"), "+", value(1)))),
        print(op("ListSize", v("list"))),
        print(op("ListContains", v("list"), value(4))),
        print(op("ListGet", v("list"), value(0)))
      )),
    ],
    prints: [10, 4, 5, 3, true, 9],
    kotlin: `fun main() {
    val list = mutableListOf(1, 2, 3)
    list.add(4)
    list[0] = 9
    list.removeAt(1)
    for (item in list) {
        println(item + 1)
    }
    println(list.size)
    println(list.contains(4))
    println(list[0])
}`,
  },
  {
    name: "text operations",
    blocks: [
      fun("main", steps(
        create("name", "string", value("Boozle")),
        print(op("Join", value("Hi "), op("Join", v("name"), value("s!")))),
        print(op("Join", v("name"), value(" costs $5"))),
        print(op("TextLength", v("name"))),
        print(op("TextUppercase", v("name"))),
        print(op("TextLowercase", v("name"))),
        print(op("TextContains", v("name"), value("oo"))),
        print(math(op("ToInt", value("4")), "+", value(1))),
        print(op("ToText", value(-5))),
        print(op("Join", value("list: "), value([1, 2])))
      )),
    ],
    prints: ["Hi Boozles!", "Boozle costs $5", 6, "BOOZLE", "boozle", true, 5, "-5", "list: [1, 2]"],
    kotlin: `fun main() {
    var name: String = "Boozle"
    println("Hi \${name}s!")
    println("$name costs \\$5")
    println(name.length)
    println(name.uppercase())
    println(name.lowercase())
    println(name.contains("oo"))
    println("4".toInt() + 1)
    println((-5).toString())
    println("list: \${listOf(1, 2)}")
}`,
  },
  {
    name: "maths",
    blocks: [
      fun("main", steps(
        print(math(value(5), "/", value(2))),
        print(math(value(-7), "%", value(3))),
        print(math(math(value(1), "+", value(2)), "*", value(3))),
        print(math(value(10), "-", math(value(3), "-", value(2)))),
        print(op("Round", value(2.5, "float"))),
        print(op("Min", value(3), value(2))),
        print(op("Max", value(3), math(value(2), "*", value(4)))),
        print(op("Random", value(4), value(4)))
      )),
    ],
    prints: [2, -1, 9, 9, 3, 2, 8, 4],
    kotlin: `fun main() {
    println(5 / 2)
    println(-7 % 3)
    println((1 + 2) * 3)
    println(10 - (3 - 2))
    println(2.5.roundToInt())
    println(minOf(3, 2))
    println(maxOf(3, 2 * 4))
    println((4..4).random())
}`,
  },
  {
    name: "functions with early return, called for the result and as a step",
    blocks: [
      fun("main", steps(op("Run", call("greet", value("you"))), print(call("size", value(20))), print(call("size", value(1))))),
      fun("greet", print(op("Join", value("hi "), v("who"))), { params: [{ name: "who", type: "string" }] }),
      fun("size", when(compare(v("n"), ">", value(10)), op("Return", value("big"))), {
        params: [{ name: "n", type: "int" }],
        output: value("small"),
      }),
    ],
    prints: ["hi you", "big", "small"],
    kotlin: `fun main() {
    greet("you")
    println(size(20))
    println(size(1))
}

fun greet(who: String) {
    println("hi $who")
}

fun size(n: Int): String {
    if (n > 10) {
        return "big"
    }
    return "small"
}`,
  },
]
