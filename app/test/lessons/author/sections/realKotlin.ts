import { prints, returns, check, type Lesson, type Section } from "./_imports"

const section: Section = {
  id: "pure-code",
  order: 700,
  title: "Real Kotlin",
  description: "No blocks, only code",
}

const lessons: Lesson[] = [
  {
    section: section.id,
    id: "println",
    order: 10,
    title: "Say it in Kotlin",
    description: "Your first line of real Kotlin",
    color: "#be93fe",
    character: "laptop",
    // scene: Boozle at a tiny laptop, keys bigger than its hands
    story:
      "No blocks this time, just text. This is how Kotlin programmers work every day.\n\n" +
      "You already know all the pieces. `fun main() { ... }` is the orange **main** block, and everything between the curly brackets runs from top to bottom. The **print** block is written `println(...)`, with the message in double quotes.\n\n" +
      "Add a line that prints **Hello Kotlin**.",
    goal: "Print Hello Kotlin with println.",
    hints: [
      "Click between the curly brackets and type a new line.",
      "A print block becomes println followed by round brackets.",
      "Type println(\"Hello Kotlin\") inside main.",
    ],
    tests: [
      {
        args: [[]],
        run: {
          hello: prints("Boozle reads Hello Kotlin", ["Hello Kotlin"], {
            empty: "Nothing was printed. Add println(\"Hello Kotlin\") between the curly brackets.",
          }),
        },
      },
    ],
    editor: {
      type: "code",
      initialValue: "fun main() {\n    // type your line here\n}\n",
      solution: 'fun main() {\n    println("Hello Kotlin")\n}\n',
    },
  },
  {
    section: section.id,
    id: "val-and-var",
    order: 20,
    title: "val and var",
    description: "Some boxes can change, some cannot",
    color: "#ffd6a5",
    character: "box",
    // scene: Boozle with a snack box, one apple being taken out
    story:
      "In blocks you made a variable, a box with a name. In Kotlin you choose what kind of box it is.\n\n" +
      "```kt\nval name = \"Boozle\"\nvar snacks = 3\n```\n\n" +
      "A **val** can never change after you fill it. A **var** can: `snacks = snacks - 1`.\n\n" +
      "I have 3 snacks and eat one, then another. Kotlin shows a red mark because **snacks** is a val. Fix it so the program prints **1**.",
    goal: "Make snacks a var, so the program prints 1.",
    hints: [
      "Look at the first line inside main. It starts with val.",
      "A box that has to change needs the word var instead of val.",
      "Change val snacks = 3 into var snacks = 3.",
    ],
    tests: [
      {
        args: [[]],
        run: {
          one: prints("Boozle has 1 snack left", ["1"], {
            empty: "Nothing was printed. Does the program run without a red mark? Check val and var.",
            wrong: "`The program printed ${got}, but 1 snack is left.`",
          }),
        },
      },
    ],
    editor: {
      type: "code",
      initialValue:
        "fun main() {\n    val snacks = 3\n    snacks = snacks - 1\n    snacks = snacks - 1\n    println(snacks)\n}\n",
      solution:
        "fun main() {\n    var snacks = 3\n    snacks = snacks - 1\n    snacks = snacks - 1\n    println(snacks)\n}\n",
    },
  },
  {
    section: section.id,
    id: "if",
    order: 30,
    title: "If, in Kotlin",
    description: "Choose with if and else",
    color: "#a8e6cf",
    character: "crossroads",
    // scene: Boozle at a fork in the path, one side sunny, one side rainy
    story:
      "The green **if** block looks like this in Kotlin:\n\n" +
      "```kt\nif (temperature < 10) {\n    println(\"Hoodie on\")\n} else {\n    println(\"T-shirt day\")\n}\n```\n\n" +
      "The question goes in round brackets, the steps in curly brackets. **else** is what runs when the answer is no.\n\n" +
      "The function **advice** gets the **temperature**. Below 10 it should print **Hoodie on**, otherwise **T-shirt day**.",
    goal: "Print Hoodie on below 10 degrees, otherwise T-shirt day.",
    hints: [
      "Write the if inside the curly brackets of advice, and use temperature in the question.",
      "if (temperature < 10) { ... } else { ... }",
      "Put println(\"Hoodie on\") in the if part and println(\"T-shirt day\") in the else part.",
    ],
    tests: [
      {
        args: [[5], [20], [9], [10]],
        run: {
          advice: prints(
            "Boozle picks the right clothes for the weather",
            { js: "args[0] < 10 ? ['Hoodie on'] : ['T-shirt day']" },
            {
              empty: "Nothing was printed. Write an if and else inside advice.",
              wrong:
                "`At ${args[0]} degrees Boozle printed \"${got}\", but it should print \"${want[i]}\". Is the question temperature < 10?`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "code",
      entrypoint: "advice",
      argnames: ["temperature"],
      initialValue:
        "fun advice(temperature: Int) {\n    // choose with if and else\n}\n\nfun main() {\n    advice(5)\n}\n",
      solution:
        'fun advice(temperature: Int) {\n    if (temperature < 10) {\n        println("Hoodie on")\n    } else {\n        println("T-shirt day")\n    }\n}\n\nfun main() {\n    advice(5)\n}\n',
    },
  },
  {
    section: section.id,
    id: "for",
    order: 40,
    title: "Counting with for",
    description: "Repeat with a counter, in one line",
    color: "#ffb7c5",
    character: "loop",
    // scene: Boozle and Pip the snail on a race track, step markers on the ground
    story:
      "Pip the snail is racing, one slow step at a time. A **for** loop counts the steps:\n\n" +
      "```kt\nfor (step in 1..5) {\n    println(step)\n}\n```\n\n" +
      "`1..5` means every number from 1 to 5. The counter **step** is a new variable for each round. If you do not need the counter, `repeat(5) { ... }` does the same job.\n\n" +
      "Make **steps** print 1, 2, 3 and so on up to the number it gets, then print **Pip made it**.",
    goal: "Print 1 up to the number of steps, then Pip made it.",
    hints: [
      "Write the for loop inside the curly brackets of steps.",
      "for (step in 1..count) { ... } uses the input count at the end of the range.",
      "Print the counter inside the loop, and print Pip made it after the closing curly bracket.",
    ],
    tests: [
      {
        args: [[3], [5], [1]],
        run: {
          steps: prints(
            "Pip counts every step, then arrives",
            { js: "[...Array.from({length: args[0]}, (_, i) => i + 1), 'Pip made it']" },
            {
              empty: "Nothing was printed. Write a for loop inside steps.",
              wrong:
                "`Line ${i+1} says \"${got}\", but it should say \"${want[i]}\". Does the loop start at 1 and end at count?`",
              tooMany: "`More lines than needed were printed. Print Pip made it only once, after the loop.`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "code",
      entrypoint: "steps",
      argnames: ["count"],
      initialValue:
        "fun steps(count: Int) {\n    // count the steps with for\n}\n\nfun main() {\n    steps(5)\n}\n",
      solution:
        'fun steps(count: Int) {\n    for (step in 1..count) {\n        println(step)\n    }\n    println("Pip made it")\n}\n\nfun main() {\n    steps(5)\n}\n',
    },
  },
  {
    section: section.id,
    id: "functions",
    order: 50,
    title: "Your own function",
    description: "Give a job a name and reuse it",
    color: "#b5ead7",
    character: "machine",
    // scene: Boozle feeding snacks into a machine that prints a price tag
    story:
      "A function is a little machine: things go in, one thing comes out. In Kotlin it looks like this:\n\n" +
      "```kt\nfun double(number: Int): Int {\n    return number * 2\n}\n```\n\n" +
      "The inputs are in round brackets, each with a type. **: Int** after them says what comes out, and **return** hands it back.\n\n" +
      "Make **total** give back the price of all my snacks: the number of snacks times the price of one.",
    goal: "Return snacks times price from total.",
    hints: [
      "Look for the line with return inside total. It always gives back 0 right now.",
      "Multiply the two inputs with *.",
      "Write return snacks * price.",
    ],
    tests: [
      {
        args: [[3, 2], [5, 4], [0, 7], [1, 1]],
        run: {
          total: returns(
            "The machine gives back the price of all snacks",
            { js: "args[0] * args[1]" },
            { wrong: "`With ${args[0]} snacks at ${args[1]} each it gave back ${got}, but it should be ${want}.`" }
          ),
        },
      },
    ],
    editor: {
      type: "code",
      entrypoint: "total",
      argnames: ["snacks", "price"],
      initialValue:
        "fun total(snacks: Int, price: Int): Int {\n    return 0\n}\n\nfun main() {\n    println(total(3, 2))\n}\n",
      solution:
        "fun total(snacks: Int, price: Int): Int {\n    return snacks * price\n}\n\nfun main() {\n    println(total(3, 2))\n}\n",
    },
  },
  {
    section: section.id,
    id: "a-list",
    order: 60,
    title: "A list of snacks",
    description: "Many things in one variable",
    color: "#c7ceea",
    character: "list",
    // scene: Boozle's snack shelf, labeled 0, 1, 2
    story:
      "My snack shelf is a **list**:\n\n" +
      "```kt\nval snacks = listOf(\"toast\", \"apple\", \"banana\")\n```\n\n" +
      "`snacks[0]` is the first item, because Kotlin counts from 0. `snacks.size` is how many there are, and a for loop can visit each one: `for (snack in snacks) { ... }`.\n\n" +
      "Print every snack on its own line, then print how many snacks there are.",
    goal: "Print each snack, then how many there are.",
    hints: [
      "Use for (snack in snacks) { ... } inside main, below the list.",
      "Inside the loop, print snack. After the loop, print the size.",
      "After the loop, write println(snacks.size).",
    ],
    tests: [
      {
        args: [[]],
        run: {
          list: prints(
            "Boozle reads out the shelf and counts it",
            ["toast", "apple", "banana", "3"],
            {
              empty: "Nothing was printed. Add a for loop below the list.",
              wrong: "`Line ${i+1} says \"${got}\", but it should say \"${want[i]}\". Print each snack first, then the size.`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "code",
      initialValue:
        'fun main() {\n    val snacks = listOf("toast", "apple", "banana")\n    // print every snack, then how many there are\n}\n',
      solution:
        'fun main() {\n    val snacks = listOf("toast", "apple", "banana")\n    for (snack in snacks) {\n        println(snack)\n    }\n    println(snacks.size)\n}\n',
    },
  },
  {
    section: section.id,
    id: "party",
    order: 70,
    title: "Kit's party shop",
    description: "Put it all together in one program",
    color: "#ffdac1",
    character: "celebrate",
    confetti: true,
    // scene: Boozle behind a party snack stand, balloons, Kit waving
    story:
      "Kit's party is coming and I need a plan for the snacks. This program uses everything you know: a function, a list, a loop and an if.\n\n" +
      "Finish the **price** function (toast 2, apple 1, anything else 3). Then, in **party**, add up the price of every snack for each guest and print **Total** and the number, like `Total: 12`. Last: above 30 print **Big party**, otherwise **Cozy party**.",
    goal: "Print Total: and the price, then Big party above 30, else Cozy party.",
    hints: [
      "Start with price: if (snack == \"toast\") { return 2 }, then an else if for apple, then return 3.",
      "In party, go through every snack with for and add price(snack) to cost. Multiply by guests, then print.",
      "println(\"Total: \" + total) prints the total, then an if with total > 30 decides the last line.",
    ],
    tests: [
      {
        args: [[2], [5], [6], [0]],
        run: {
          shop: check(
            "Boozle prints the total and the party size",
            "const total=args[0]*6;const want=['Total: '+total,total>30?'Big party':'Cozy party'];" +
              "if(out.length===0)return 'Nothing was printed. Finish the party function.';" +
              "const norm=s=>String(s).trim().toLowerCase().replace(/\\s+/g,' ');" +
              "if(norm(out[0])!==norm(want[0]))return `With ${args[0]} guests the first line says \"${out[0]}\", but it should say \"${want[0]}\". A guest eats toast (2), an apple (1) and a banana (3).`;" +
              "if(out.length<2)return 'The last line is missing. Print Big party or Cozy party.';" +
              "if(norm(out[1])!==norm(want[1]))return `With ${args[0]} guests the second line says \"${out[1]}\", but it should say \"${want[1]}\". Is the limit 30, and is it above 30 for Big party?`;" +
              "if(out.length>2)return 'Too many lines were printed. Only the total and one party size are needed.';" +
              "return true;"
          ),
        },
      },
    ],
    editor: {
      type: "code",
      entrypoint: "party",
      argnames: ["guests"],
      initialValue:
        'fun price(snack: String): Int {\n    // toast costs 2, apple costs 1, anything else costs 3\n    return 0\n}\n\n' +
        'fun party(guests: Int) {\n    val snacks = listOf("toast", "apple", "banana")\n    var cost = 0\n    // add the price of every snack to cost\n\n' +
        '    val total = cost * guests\n    // print the total, then Big party or Cozy party\n}\n\n' +
        "fun main() {\n    party(4)\n}\n",
      solution:
        'fun price(snack: String): Int {\n    if (snack == "toast") {\n        return 2\n    } else if (snack == "apple") {\n        return 1\n    }\n    return 3\n}\n\n' +
        'fun party(guests: Int) {\n    val snacks = listOf("toast", "apple", "banana")\n    var cost = 0\n    for (snack in snacks) {\n        cost = cost + price(snack)\n    }\n    val total = cost * guests\n' +
        '    println("Total: " + total)\n    if (total > 30) {\n        println("Big party")\n    } else {\n        println("Cozy party")\n    }\n}\n\n' +
        "fun main() {\n    party(4)\n}\n",
    },
  },
]

export default { section, lessons }
