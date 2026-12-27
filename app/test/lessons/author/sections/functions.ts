import {
  at, call, drawer, fun, join, lock, main, math, print, prints, returns, run, steps, usesCode, value, variable,
  type Lesson, type Section,
} from "./_imports"

const section: Section = {
  id: "functions",
  order: 500,
  title: "Your own tools",
  description: "Give a group of steps a name and use it again and again",
}

const text = (it: string) => value(it, "string", { editable: false })
const typedText = () => value("", "string", { placeholder: "text" })

const lessons: Lesson[] = [
  {
    section: section.id,
    id: "calling",
    order: 10,
    title: "Call a function",
    description: "A named group of steps you can use whenever you like",
    color: "#ffb3a7",
    character: "machine",
    // scene: Boozle pressing a big button on a small machine, a banner pops out
    story:
      "Next to **main** you can see a second orange block called **cheer**. It is a **function**: a group of steps with a name. I wrote it, and it cheers for me.\n\n" +
      "A function only does something when you **call** it. Take the **run** block from the drawer on the left, put it into **main**, and snap the **cheer** call block into it. You find the call block in the drawer too.\n\n" +
      "You can call a function as often as you like. Call **cheer** three times.",
    goal: "Call cheer three times from main.",
    hints: [
      "The call block named cheer is in the drawer. It fits into the run block.",
      "Every call needs its own run block. Put three of them into main, one under the other.",
      "main needs three run blocks, and each one holds a cheer call.",
    ],
    tests: [
      {
        args: [[]],
        run: {
          cheer: prints(
            "Boozle cheers three times",
            ["Hip, hip!", "Hooray!", "Hip, hip!", "Hooray!", "Hip, hip!", "Hooray!"],
            {
              empty: "No cheering yet. Put a run block with the cheer call into main, then press run.",
              tooFew:
                "`Boozle cheered ${Math.floor(out.length/2)} time(s), but should cheer 3 times. Call cheer once more.`",
              tooMany: "`Boozle cheered more than 3 times. Do you have an extra call in main?`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [
        main(fun("main")),
        at(420, 40, lock(fun("cheer", steps(print(text("Hip, hip!")), print(text("Hooray!"))), { nameEditable: false }), true)),
      ],
      drawer: [drawer(run()), drawer(print())],
      solution: [
        main(fun("main", steps(run(call("cheer")), run(call("cheer")), run(call("cheer"))))),
        at(420, 40, fun("cheer", steps(print(text("Hip, hip!")), print(text("Hooray!"))), { nameEditable: false })),
      ],
    },
  },
  {
    section: section.id,
    id: "parameters",
    order: 20,
    title: "Hand it a value",
    description: "A function can take something to work with",
    color: "#ffe29a",
    character: "mailbox",
    // scene: Boozle at a mailbox, dropping in a name card, the mailbox flag goes up
    story:
      "My function **greet** says hello to someone, but it does not know to whom yet. It has a slot for that: a **parameter** called **friend**.\n\n" +
      "When you call **greet**, you hand it the name to use. The call block has a hole for it. Put a **text** block into the hole and type the name.\n\n" +
      "Call **greet** twice with the **run** block: once for **Mo**, once for **Kit**.",
    goal: "Greet Mo and then Kit with the greet function.",
    hints: [
      "Put a run block into main and the greet call into it. The call block has a hole for the name.",
      "Take a text block, drop it into the hole of the call, and type Mo. Then do the same for Kit.",
      "You need two run blocks with a greet call each: one with the text Mo, one with the text Kit.",
    ],
    tests: [
      {
        args: [[]],
        run: {
          greet: prints(
            "Boozle greets Mo and then Kit",
            ["Hello, Mo", "Hello, Kit"],
            {
              empty: "Nobody was greeted yet. Put a run block with the greet call into main.",
              wrong:
                "`Line ${i+1} says \"${got}\", but it should say \"${want[i]}\". Did you type the name into the text block?`",
              tooFew: "`Only ${out.length} of 2 people were greeted. Call greet once more.`",
              tooMany: "`${out.length} greetings, but only 2 are needed. Is something called twice?`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [main(fun("main")), at(420, 40, greetFunction())],
      drawer: [drawer(run()), drawer(typedText())],
      solution: [
        main(
          fun(
            "main",
            steps(run(call("greet", value("Mo"))), run(call("greet", value("Kit"))))
          )
        ),
        at(420, 40, greetFunction()),
      ],
    },
  },
  {
    section: section.id,
    id: "returning",
    order: 30,
    title: "Give something back",
    description: "A function can hand an answer back to its caller",
    color: "#b8e8c0",
    character: "box",
    // scene: Boozle putting a number into a box that comes out doubled on the other side
    story:
      "Some functions do not print anything. They **return** a value: they give an answer back to whoever called them.\n\n" +
      "That is what the slot at the bottom of a function block is for. Whatever sits there is handed back. My function **double** should give back its **amount** times two, but its slot is still empty.\n\n" +
      "Build **amount * 2** and put it into the bottom slot of **double**. The **main** block already prints the answer for my **bananas**.",
    goal: "Make double give back its amount times two.",
    hints: [
      "Take a math block. It has two holes and a symbol in the middle, which you can change.",
      "Put the amount block into the left hole, the symbol should be a star (times) and type 2 on the right.",
      "Put amount * 2 into the slot at the bottom of the double block, not into main.",
    ],
    tests: [
      {
        args: [[4], [10], [0], [7]],
        run: {
          printed: prints(
            "Boozle prints the doubled number",
            { js: "[args[0]*2]" },
            {
              empty: "`Nothing came back from double, so nothing useful was printed. Fill its bottom slot.`",
              wrong:
                "`With ${args[0]} the answer should be ${want[0]}, but double gave back \"${got}\". Check the math block in the bottom slot of double.`",
            }
          ),
          back: returns(
            "The answer comes back out of main too",
            { js: "args[0]*2" },
            {
              none: "main did not give anything back. Is the bottom slot of double filled?",
              wrong: "`With ${args[0]} the answer should be ${want}, but ${got} came back.`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [
        main(
          lock(
            fun("main", print(call("double", variable("bananas"))), {
              params: [{ name: "bananas", type: "int" }],
              paramsEditable: false,
              output: call("double", variable("bananas")),
            }),
            true
          )
        ),
        at(60, 400, fun("double", null, { params: [{ name: "amount", type: "int" }], nameEditable: false, paramsEditable: false })),
      ],
      drawer: [drawer(math(undefined, "*")), drawer(value(0, "int"))],
      solution: [
        main(
          fun("main", print(call("double", variable("bananas"))), {
            params: [{ name: "bananas", type: "int" }],
            paramsEditable: false,
            output: call("double", variable("bananas")),
          })
        ),
        at(
          60,
          400,
          fun("double", null, {
            params: [{ name: "amount", type: "int" }],
            nameEditable: false,
            paramsEditable: false,
            output: math(variable("amount"), "*", value(2)),
          })
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "helpers",
    order: 40,
    title: "Functions helping functions",
    description: "A function can call another function",
    color: "#c9b8f5",
    character: "toolbox",
    // scene: Boozle at a workbench, a small tool hands a part to a bigger tool
    story:
      "Functions can call other functions, just like **main** does. Then a big job is made of small helpers.\n\n" +
      "I plant two square flower beds. My function **area** already works out the area of one square bed: its **side** times itself. The function **totalArea** should add up both beds, but its bottom slot is empty.\n\n" +
      "Fill its slot with a math block that adds **area** of **small** and **area** of **big**.",
    goal: "Let totalArea give back the area of both beds, using area twice.",
    hints: [
      "The call blocks for area are in the drawer. Put a math block into the bottom slot of totalArea.",
      "Set the math block to plus. Put one area call into each hole.",
      "Hand small to the first area call and big to the second one.",
    ],
    tests: [
      {
        args: [[]],
        run: {
          printed: prints(
            "Boozle prints the area of both beds",
            ["13", "41"],
            {
              empty: "`Nothing came back from totalArea yet. Fill its bottom slot.`",
              wrong:
                "`Line ${i+1} should be ${want[i]} (beds of ${i==0?'2 and 3':'5 and 4'}), but it says \"${got}\".`",
            }
          ),
          helper: usesCode(
            "totalArea asks area for help",
            /await area\(.*await area\(/s,
            "totalArea should call the area function once for each bed."
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [
        main(
          lock(
            fun("main", steps(print(call("totalArea", value(2), value(3))), print(call("totalArea", value(5), value(4))))),
            true
          )
        ),
        at(620, 40, areaFunction()),
        at(
          60,
          400,
          fun("totalArea", null, {
            params: [
              { name: "small", type: "int" },
              { name: "big", type: "int" },
            ],
            nameEditable: false,
            paramsEditable: false,
          })
        ),
      ],
      drawer: [drawer(math(undefined, "+")), drawer(math(undefined, "*"))],
      solution: [
        main(
          fun("main", steps(print(call("totalArea", value(2), value(3))), print(call("totalArea", value(5), value(4)))))
        ),
        at(620, 40, areaFunction()),
        at(
          60,
          400,
          fun("totalArea", null, {
            params: [
              { name: "small", type: "int" },
              { name: "big", type: "int" },
            ],
            nameEditable: false,
            paramsEditable: false,
            output: math(call("area", variable("small")), "+", call("area", variable("big"))),
          })
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "party-planner",
    order: 50,
    title: "Kit's party planner",
    description: "Write your own functions and plan a birthday party",
    color: "#ffc4e1",
    character: "celebrate",
    // scene: Boozle with a pile of balloons and cupcakes, a banner for Kit
    story:
      "Kit's birthday party is coming and I want to plan it with functions. This time you write them yourself.\n\n" +
      "Take **function** blocks from the drawer, click a name to rename it, and give each one a **guests** input. Make **balloons** (2 for every guest), **cupcakes** (1 for every guest plus 2 extra) and **total**, which adds the two.\n\n" +
      "Then let **main** print all three numbers, in that order.",
    goal: "Write balloons, cupcakes and total, and print the three numbers for the guests.",
    hints: [
      "Build one function at a time. Name it, give it a guests input, and put its answer into the bottom slot.",
      "balloons is guests * 2, cupcakes is guests + 2, and total adds the two functions. The call blocks appear in the drawer once the functions exist.",
      "main gets three print blocks. Each one holds a call: balloons, cupcakes and total, all handed the guests value of main.",
    ],
    confetti: true,
    tests: [
      {
        args: [[4], [10], [1], [0]],
        run: {
          party: prints(
            "Boozle prints balloons, cupcakes and the total",
            { js: "[args[0]*2, args[0]+2, args[0]*2+args[0]+2]" },
            {
              empty: "Nothing was printed yet. Make the functions, then print a call of each one in main.",
              wrong:
                "`With ${args[0]} guests line ${i+1} should be ${want[i]}, but it says \"${got}\". Check the function for that line.`",
              tooFew: "`Only ${out.length} of 3 numbers were printed: balloons, cupcakes and the total.`",
            }
          ),
          helper: usesCode(
            "total uses the other functions",
            /async function (?!main)(\w+)\([^)]*\) \{[^]*async function (?!main)(\w+)\([^)]*\) \{[^]*async function (?!main)(\w+)\([^)]*\) \{/,
            "Make three functions of your own: balloons, cupcakes and total."
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [main(fun("main", null, { params: [{ name: "guests", type: "int" }], paramsEditable: false }))],
      drawer: [
        drawer(fun("function", null, { params: [] }), 3),
        drawer(print()),
        drawer(math(undefined, "*")),
        drawer(value(2, "int")),
      ],
      solution: [
        main(
          fun(
            "main",
            steps(
              print(call("balloons", variable("guests"))),
              print(call("cupcakes", variable("guests"))),
              print(call("total", variable("guests")))
            ),
            { params: [{ name: "guests", type: "int" }], paramsEditable: false }
          )
        ),
        at(420, 40, fun("balloons", null, { params: [{ name: "forBalloons", type: "int" }], output: math(variable("forBalloons"), "*", value(2)) })),
        at(780, 40, fun("cupcakes", null, { params: [{ name: "forCupcakes", type: "int" }], output: math(variable("forCupcakes"), "+", value(2)) })),
        at(
          420,
          400,
          fun("total", null, {
            params: [{ name: "forTotal", type: "int" }],
            output: math(call("balloons", variable("forTotal")), "+", call("cupcakes", variable("forTotal"))),
          })
        ),
      ],
    },
  },
]

function areaFunction() {
  return lock(
    fun("area", null, {
      params: [{ name: "side", type: "int" }],
      nameEditable: false,
      paramsEditable: false,
      output: math(variable("side"), "*", variable("side")),
    }),
    true
  )
}

function greetFunction() {
  return lock(
    fun("greet", print(join(text("Hello, "), variable("friend"))), {
      params: [{ name: "friend", type: "string" }],
      nameEditable: false,
      paramsEditable: false,
    }),
    true
  )
}

export default { section, lessons }
