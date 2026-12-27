import {
  code, codeValue, drawer, fun, main, print, prints, steps, value, when,
  type Lesson, type Section,
} from "./_imports"

const section: Section = {
  id: "melting",
  order: 600,
  title: "Blocks melt into code",
  description: "Real Kotlin appears inside your blocks",
}

const lessons: Lesson[] = [
  {
    section: section.id,
    id: "a-word-of-kotlin",
    order: 10,
    title: "A word of Kotlin",
    description: "A block that understands real code",
    color: "#c7f0d8",
    character: "melting",
    // scene: Boozle pokes a block that starts to drip into curly letters
    story:
      "Look at the print block: its hole is now a block with a little **code field**. Whatever you type there is real Kotlin, the language that programmers use.\n\n" +
      "In Kotlin, text is always wrapped in **double quotes**. Without the quotes, Kotlin thinks you mean the name of something.\n\n" +
      "Type `\"Hi Kotlin\"` into the code field, quotes included, and run it.",
    goal: "Print Hi Kotlin by typing it, with quotes, into the code block.",
    hints: [
      "Click into the code field of the block and type.",
      "Text needs a double quote at the start and at the end.",
      "Type \"Hi Kotlin\" with both quotes.",
    ],
    language: "unset",
    tests: [
      {
        args: [[]],
        run: {
          hi: prints("Boozle says Hi Kotlin", ["Hi Kotlin"], {
            empty: "Nothing was printed. Type \"Hi Kotlin\" into the code field.",
          }),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [main(fun("main", print(codeValue(""))))],
      drawer: [],
      solution: [main(fun("main", print(codeValue('"Hi Kotlin"'))))],
    },
  },
  {
    section: section.id,
    id: "a-value-in-kotlin",
    order: 20,
    title: "Sums and shouting",
    description: "Kotlin can calculate and change text",
    color: "#ffe0a8",
    character: "machine",
    // scene: Boozle feeds a number into a humming machine, a big 42 pops out
    story:
      "A code field can hold more than one word. Kotlin can do **maths**: type `6 * 7` and it works out the answer, because `*` means times.\n\n" +
      "Text can do tricks too. If you add `.uppercase()` right behind a piece of text, Kotlin turns it into capital letters.\n\n" +
      "Fill the first code field with `6 * 7` and the second with `\"boozle\".uppercase()`, then run.",
    goal: "Print 42 and BOOZLE by typing Kotlin into the two code fields.",
    hints: [
      "Each print block has its own code field. Click into it and type.",
      "The first field gets 6 * 7. The second one needs quotes around boozle.",
      "Type \"boozle\".uppercase() with the quotes, a dot, and round brackets at the end.",
    ],
    language: "unset",
    tests: [
      {
        args: [[]],
        run: {
          both: prints("Boozle prints 42 and BOOZLE", ["42", "BOOZLE"], {
            empty: "Nothing was printed. Type 6 * 7 into the first code field and \"boozle\".uppercase() into the second.",
            wrong: "`Line ${i+1} says \"${got}\", but it should say \"${want[i]}\". Check the code field of that print block.`",
          }, { exact: true }),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [main(fun("main", steps(print(codeValue("")), print(codeValue("")))))],
      drawer: [],
      solution: [main(fun("main", steps(print(codeValue("6 * 7")), print(codeValue('"boozle".uppercase()')))))],
    },
  },
  {
    section: section.id,
    id: "a-whole-line",
    order: 30,
    title: "A whole line",
    description: "A code block holds a full Kotlin step",
    color: "#f8c8dc",
    character: "print",
    // scene: Boozle squeezes a small block between two big ones
    story:
      "Some code fields are not a value but a whole **step**. Take the **code** block from the drawer on the left and drop it between the two print blocks.\n\n" +
      "Its field is a full line of Kotlin. You already know the Kotlin version of print: `println(\"Pip is slow\")`. Type it in, quotes and brackets included.\n\n" +
      "Boozle says Ready, then Pip, then Go.",
    goal: "Put a code block between the prints and type println(\"Pip is slow\") into it.",
    hints: [
      "The code block is in the drawer on the left. Drop it below the first print block.",
      "The last print block must come after the code block.",
      "Type println(\"Pip is slow\") into the code block.",
    ],
    language: "unset",
    tests: [
      {
        args: [[]],
        run: {
          order: prints("Boozle says Ready, Pip is slow, Go", ["Ready", "Pip is slow", "Go"], {
            empty: "Nothing was printed. Run the program.",
            wrong: "`Line ${i+1} says \"${got}\", but it should say \"${want[i]}\". Is the code block between the two print blocks?`",
            tooFew: "`Only ${out.length} lines were printed. Did you type println(\"Pip is slow\") into the code block?`",
          }),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [main(fun("main", steps(print(value("Ready")), print(value("Go")))))],
      drawer: [drawer(code(""), 1)],
      solution: [
        main(fun("main", steps(print(value("Ready")), code('println("Pip is slow")'), print(value("Go"))))),
      ],
    },
  },
  {
    section: section.id,
    id: "blocks-and-code-talk",
    order: 40,
    title: "Blocks and code share names",
    description: "Use a block's variable inside Kotlin",
    color: "#c8e6ff",
    character: "box",
    // scene: Boozle counts snacks in a box and writes the question on a note
    story:
      "Blocks and code live in the same program, so they share names. The input **snacks** of the main block can be used inside any code field.\n\n" +
      "Boozle only throws the party when there are more than 3 snacks. Take the **if** block from the drawer, and let a code field answer the question: type `snacks > 3`. Inside, print **Party time**.",
    goal: "Print Party time only when snacks is more than 3, using a code field as the question.",
    hints: [
      "Put the if block into main. Its question slot takes the code field block.",
      "Type snacks > 3 into the code field, and put the print block inside the if.",
      "Print Party time inside the if block. With 2 snacks nothing should be printed.",
    ],
    language: "unset",
    tests: [
      {
        args: [[5], [2], [4], [3]],
        run: {
          party: prints(
            "Boozle throws the party only with more than 3 snacks",
            { js: "args[0] > 3 ? ['Party time'] : []" },
            {
              empty: "No party. Type snacks > 3 into the code field and print Party time inside the if block.",
              tooMany: "`With ${args[0]} snacks there should be no party. Check the question: snacks > 3.`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [main(fun("main", undefined, { params: [{ name: "snacks", type: "int" }], paramsEditable: false }))],
      drawer: [drawer(when(), 1), drawer(print()), drawer(value("", "string", { placeholder: "text" })), drawer(codeValue(""), 1)],
      solution: [
        main(
          fun("main", when(codeValue("snacks > 3"), print(value("Party time"))), {
            params: [{ name: "snacks", type: "int" }],
            paramsEditable: false,
          })
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "a-loop-in-kotlin",
    order: 50,
    title: "A loop made of code",
    description: "Several lines of Kotlin in one block",
    color: "#d9c8ff",
    character: "loop",
    // scene: Boozle in front of a long paper strip of Hooray, proud
    story:
      "This code block is tall: it holds **several lines** of Kotlin. That is enough for a whole loop.\n\n" +
      "Kotlin writes \"count from 1 to 3\" as `for (i in 1..3)`, and the lines to repeat go between curly brackets. Type these three lines into the block:\n\n" +
      "```\nfor (i in 1..3) {\n    println(\"Hooray \" + i)\n}\n```\n\n" +
      "Press Enter for each new line.",
    goal: "Print Hooray 1, Hooray 2 and Hooray 3 with a for loop typed into the big code block.",
    hints: [
      "Click into the tall code block, between Party and Done.",
      "The first line is for (i in 1..3) {, the last line is just }.",
      "The middle line is println(\"Hooray \" + i). Press Enter between the lines.",
    ],
    language: "unset",
    tests: [
      {
        args: [[]],
        run: {
          hooray: prints(
            "Boozle cheers three times",
            ["Party", "Hooray 1", "Hooray 2", "Hooray 3", "Done"],
            {
              empty: "Nothing was printed. Run the program.",
              wrong: "`Line ${i+1} says \"${got}\", but it should say \"${want[i]}\". Check the three lines in the big code block.`",
              tooFew: "`Only ${out.length} lines were printed. Type the for loop into the big code block.`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [
        main(fun("main", steps(print(value("Party", "string", { editable: false })), code("", 4), print(value("Done", "string", { editable: false }))))),
      ],
      drawer: [],
      solution: [
        main(
          fun(
            "main",
            steps(
              print(value("Party")),
              code('for (i in 1..3) {\n    println("Hooray " + i)\n}', 4),
              print(value("Done"))
            )
          )
        ),
      ],
    },
  },
]

export default { section, lessons }
