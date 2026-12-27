import {
  and, compare, create, drawer, forEach, forRange, fun, lock, loopWhile, main, math, op, print, prints,
  repeat, returns, set, setBlock, steps, stopLoop, usesCode, value, variable, when, whenElse,
  type Lesson, type Section,
} from "./_imports"

const section: Section = {
  id: "loops",
  order: 400,
  title: "Again and again",
  description: "Let the computer repeat things, so you don't have to",
}

const text = () => value("", "string", { placeholder: "text" })
const number = () => value(0, "int")

const lessons: Lesson[] = [
  {
    section: section.id,
    id: "repeat",
    order: 10,
    title: "Clap, clap, clap",
    description: "Say it once, repeat it five times",
    color: "#ffb3c7",
    character: "loop",
    // scene: Boozle clapping with five tiny sparkles around the hands
    story:
      "Kit's birthday party is coming, and I want to cheer. One clap is easy: a **print** block with the text **Clap**.\n\n" +
      "But Kit deserves five claps, and dragging five print blocks is tiring. A **loop** repeats blocks again and again. The **repeat** block runs everything inside it as often as the number says.\n\n" +
      "Take a **repeat** block, a **print** block, a **text** block and a **number** block from the drawer. Print **Clap**, repeated **5** times.",
    goal: "Print Clap five times, using the repeat block.",
    hints: [
      "Put the repeat block into main, and the print block inside the repeat block.",
      "Type Clap into the text block, and 5 into the number block on the repeat block.",
      "You only get one print block. The repeat block runs it five times.",
    ],
    tests: [
      {
        args: [[]],
        run: {
          claps: prints("Boozle claps five times", ["Clap", "Clap", "Clap", "Clap", "Clap"], {
            empty: "Nobody is clapping yet. Put a print block inside the repeat block, then press run.",
            wrong: "`Line ${i+1} says \"${got}\". Boozle should only clap: print the text Clap.`",
            tooFew: "`Boozle clapped ${out.length} times, but Kit needs 5. Check the number on the repeat block.`",
            tooMany: "`Boozle clapped ${out.length} times, but Kit only needs 5. Check the number on the repeat block.`",
          }),
          loop: usesCode(
            "Boozle uses a repeat block",
            /for \(let kute_round/,
            "Boozle clapped, but without a repeat block. Put the print block inside a repeat block."
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [main(fun("main"))],
      drawer: [drawer(repeat()), drawer(print(), 1), drawer(text()), drawer(number())],
      solution: [main(fun("main", repeat(value(5), print(value("Clap")))))],
    },
  },
  {
    section: section.id,
    id: "count-with-for",
    order: 20,
    title: "Counting stairs",
    description: "A loop that counts for you",
    color: "#a8e6cf",
    character: "counter",
    // scene: Pip the snail on a staircase of numbered steps
    story:
      "Pip the snail is climbing the stairs to my door, and I like to count along.\n\n" +
      "The **for** block counts for you. It runs the blocks inside once for every number from a start to an end. The current number lives in a variable, the **counter**. Here it is called **step**: first 1, then 2, then 3.\n\n" +
      "Count from **1** up to **stairs** (an input of main), and print the **step** block each round.",
    goal: "Print the numbers from 1 up to stairs, one per line.",
    hints: [
      "Put the for block into main. The first slot is the start, the second slot is the end.",
      "The start is the number 1. The end is the stairs block. Print the step block inside the loop.",
      "Print the step block, not the stairs block. For 3 stairs, the Output should show 1, 2 and 3.",
    ],
    tests: [
      {
        args: [[3], [6], [1]],
        run: {
          stairs: prints(
            "Boozle counts every stair",
            { js: "Array.from({length: args[0]}, (_, i) => i + 1)" },
            {
              empty: "Boozle is not counting yet. Print the step block inside the for block.",
              wrong:
                "`Line ${i+1} says \"${got}\", but it should say ${want[i]}. Does the counting start at 1, and do you print the step block?`",
              tooFew: "`The counting stopped at ${out[out.length-1]}, but Pip has ${args[0]} stairs. Does the loop end at stairs?`",
              tooMany: "`The counting went past ${args[0]}. The end of the loop should be the stairs block.`",
            }
          ),
          loop: usesCode(
            "Boozle uses a for block",
            /for \(let \w+ = /,
            "Use the for block to count, so the computer does the counting for you."
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [
        main(fun("main", undefined, { params: [{ name: "stairs", type: "int" }], paramsEditable: false })),
      ],
      drawer: [drawer(forRange("step")), drawer(print()), drawer(number())],
      solution: [
        main(
          fun("main", forRange("step", value(1), variable("stairs"), print(variable("step"))), {
            params: [{ name: "stairs", type: "int" }],
            paramsEditable: false,
          })
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "while",
    order: 30,
    title: "Until they are gone",
    description: "Repeat for as long as something is true",
    color: "#ffd8a8",
    character: "machine",
    // scene: Boozle eating a stack of three snack bars, one disappearing each time
    story:
      "I have **3** snacks. I eat one at a time, and I keep going until none are left.\n\n" +
      "The **while** block repeats its blocks **while** its question is _yes_, and stops as soon as the answer is _no_. So something inside must change, or it never ends.\n\n" +
      "Build a **while** block that asks **snacks > 0**. Inside, print **snacks**, then use a **set** block to make snacks one smaller: **snacks - 1**.",
    goal: "Count the snacks down: print 3, 2 and 1.",
    hints: [
      "Hook a comparison block into the while block: snacks, then >, then 0.",
      "Inside the loop, print snacks first. Then set snacks to snacks - 1 with the set and math blocks.",
      "If the loop never stops, snacks is not getting smaller. Is the set block inside the while block?",
    ],
    tests: [
      {
        args: [[]],
        run: {
          countdown: prints(
            "Boozle eats the snacks one by one",
            [3, 2, 1],
            {
              empty: "Nothing was printed yet. Print snacks inside the while block.",
              wrong: "`Line ${i+1} says \"${got}\", but it should say ${want[i]}. Does snacks go down by exactly 1 each round?`",
              tooFew: "`The countdown stopped at ${out[out.length-1]}. Does the loop go all the way down to 1?`",
              tooMany: "`The countdown went on after 1. The loop should only run while snacks > 0.`",
            }
          ),
          loop: usesCode("Boozle uses a while block", /while \(/, "Use the while block to repeat the steps."),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [main(fun("main", lock(create("snacks", "int", value(3, "int", { editable: false })), true)))],
      drawer: [
        drawer(loopWhile()),
        drawer(compare(undefined, ">")),
        drawer(print()),
        drawer(setBlock("=")),
        drawer(math(undefined, "-")),
        drawer(number()),
      ],
      solution: [
        main(
          fun(
            "main",
            steps(
              lock(create("snacks", "int", value(3, "int", { editable: false })), true),
              loopWhile(
                compare(variable("snacks"), ">", value(0)),
                steps(print(variable("snacks")), set("snacks", math(variable("snacks"), "-", value(1))))
              )
            )
          )
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "lists",
    order: 40,
    title: "The sock drawer",
    description: "Keep many things in one list",
    color: "#a0c4ff",
    character: "list",
    // scene: Boozle's open drawer with a row of socks, one blue one with stars sticking out
    story:
      "I keep my socks in a drawer, in a row. The computer has a row like that too: a **list**. It holds many values under one name. Here the list is called **socks**.\n\n" +
      "**get item** gives you one item by its place. Careful: counting starts at **0**, so the first sock is item **0**. **size of** tells you how many items there are.\n\n" +
      "Print the first sock, the third sock and the size of the list.",
    goal: "Print the first sock, the third sock, and how many socks there are.",
    hints: [
      "You need three print blocks. Put a get item block into the first one, with socks as the list.",
      "The first sock is item 0. The third sock is item 2, because counting starts at 0.",
      "The last print gets a size of block with socks. the Output shows three lines: first sock, third sock, size.",
    ],
    tests: [
      {
        args: [[["red", "green", "blue"]], [["dots", "stripes", "plain", "stars"]], [["a", "b", "c", "d", "e"]]],
        run: {
          socks: prints(
            "Boozle finds the first sock, the third sock and counts them",
            { js: "[args[0][0], args[0][2], args[0].length]" },
            {
              empty: "Nothing was printed yet. Use print blocks with get item and size of.",
              wrong:
                "`Line ${i+1} says \"${got}\", but it should say ${want[i]}. ${i<2 ? (got===args[0][i===0?1:3] ? 'Counting starts at 0, so the first sock is item 0 and the third is item 2.' : 'Which item number is that sock?') : 'The last line is the size of the list.'}`",
              tooFew: "`Only ${out.length} of 3 lines were printed: first sock, third sock, and the size.`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [
        main(fun("main", undefined, { params: [{ name: "socks", type: "array<string>" }], paramsEditable: false })),
      ],
      drawer: [drawer(print()), drawer(op("ListGet")), drawer(op("ListSize")), drawer(number())],
      solution: [
        main(
          fun(
            "main",
            steps(
              print(op("ListGet", variable("socks"), value(0))),
              print(op("ListGet", variable("socks"), value(2))),
              print(op("ListSize", variable("socks")))
            ),
            { params: [{ name: "socks", type: "array<string>" }], paramsEditable: false }
          )
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "for-each",
    order: 50,
    title: "Hello, everyone",
    description: "Visit every item of a list",
    color: "#ffc6ff",
    character: "mailbox",
    // scene: Boozle at the door waving at a line of guests
    story:
      "The guests arrive at Kit's party, and I want to greet every one of them. A list holds their names, but I don't know how many come.\n\n" +
      "The **for each** block goes through a list from the first item to the last, and gives you the current item as a variable. Here that variable is called **friend**.\n\n" +
      "Go through **friends**, and print **Hi** followed by the name. Use the **join** block, the text **Hi** is ready in the drawer.",
    goal: "Greet every friend with Hi and their name.",
    hints: [
      "Put the for each block into main, and the friends block into its list slot.",
      "Inside the loop, print a join block: first the text Hi, then the friend block.",
      "For the friends Mo and Ada, the Output shows Hi Mo and Hi Ada.",
    ],
    tests: [
      {
        args: [[["Mo", "Ada", "Sam"]], [["Lena"]], [["Kit", "Mo", "Ada", "Sam", "Lena"]]],
        run: {
          greet: prints(
            "Boozle greets every friend",
            { js: "args[0].map(it => 'Hi ' + it)" },
            {
              empty: "Nobody was greeted yet. Print a join block inside the for each block.",
              wrong: "`Line ${i+1} says \"${got}\", but it should say \"${want[i]}\". Join the text Hi with the friend block.`",
              tooFew: "`Boozle only greeted ${out.length} of ${want.length} friends. Does the loop visit every item?`",
              tooMany: "`Boozle greeted ${out.length} times, but only ${want.length} friends came.`",
            }
          ),
          loop: usesCode(
            "Boozle uses a for each block",
            /kute\.each\(/,
            "Use the for each block to go through the list."
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [
        main(fun("main", undefined, { params: [{ name: "friends", type: "array<string>" }], paramsEditable: false })),
      ],
      drawer: [
        drawer(forEach("friend")),
        drawer(print()),
        drawer(op("Join")),
        drawer(value("Hi ", "string", { editable: false })),
      ],
      solution: [
        main(
          fun(
            "main",
            forEach("friend", variable("friends"), print(op("Join", value("Hi ", "string", { editable: false }), variable("friend")))),
            { params: [{ name: "friends", type: "array<string>" }], paramsEditable: false }
          )
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "add-to-list",
    order: 60,
    title: "Counting in twos",
    description: "Build a list one item at a time",
    color: "#caffbf",
    character: "box",
    // scene: Boozle dropping numbered cards into an empty basket
    story:
      "The frogs count in twos: 2, 4, 6. I want to collect those numbers in a list called **evens**. It starts out empty.\n\n" +
      "The **add** block puts one more item at the end of a list. Together with a loop, the list fills itself up.\n\n" +
      "Use a **for** block that counts from **1** to **count**. Each round, **add** the counter times **2** to **evens**. The finished list is handed back at the bottom of main.",
    goal: "Fill evens with the first count even numbers.",
    hints: [
      "Put the for block below the create block. It counts from 1 to count.",
      "Inside the loop, an add block takes the list evens and one item.",
      "The item is a math block: the counter times 2. For a count of 3, evens becomes 2, 4, 6.",
    ],
    tests: [
      {
        args: [[3], [5], [1]],
        run: {
          evens: returns(
            "Boozle collects the first even numbers in a list",
            { js: "Array.from({length: args[0]}, (_, i) => (i + 1) * 2)" },
            {
              wrong:
                "`The list is [${got}], but it should be [${want}]. Each round adds the counter times 2, and the loop runs count times.`",
            }
          ),
          loop: usesCode(
            "Boozle adds to the list inside a loop",
            /for \(let \w+ = [\s\S]*\.push\(/,
            "Use a for block, and put the add block inside it."
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [
        main(
          fun("main", lock(create("evens", "array<int>", value([], "array<int>", { editable: false })), true), {
            params: [{ name: "count", type: "int" }],
            paramsEditable: false,
            output: lock(variable("evens")),
          })
        ),
      ],
      drawer: [drawer(forRange("number")), drawer(op("ListAdd")), drawer(math(undefined, "*")), drawer(number())],
      solution: [
        main(
          fun(
            "main",
            steps(
              lock(create("evens", "array<int>", value([], "array<int>", { editable: false })), true),
              forRange(
                "number",
                value(1),
                variable("count"),
                op("ListAdd", variable("evens"), math(variable("number"), "*", value(2)))
              )
            ),
            { params: [{ name: "count", type: "int" }], paramsEditable: false, output: lock(variable("evens")) }
          )
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "stop-early",
    order: 70,
    title: "Found it!",
    description: "Stop a loop when you have what you need",
    color: "#9bf6ff",
    character: "stop",
    // scene: Boozle holding up a blue sock with stars, the rest of the socks still in the drawer
    story:
      "My left sock, the blue one with stars, is lost somewhere. I check the socks one by one. When I find the **blue** one, there is no reason to check the rest.\n\n" +
      "The **stop loop** block ends a loop right away. On its own it would stop in round one, so put it inside an **if** block that asks if the sock is **blue**.\n\n" +
      "Print every sock first, then stop when it is **blue**.",
    goal: "Print the socks one by one, and stop after the blue one.",
    hints: [
      "Use for each over socks. Print the sock, then add an if block below the print.",
      "The if block asks: sock == blue. Type blue into the text block.",
      "Put the stop loop block inside the if block. The blue sock is still printed, the socks after it are not.",
    ],
    tests: [
      {
        args: [[["red", "blue", "green"]], [["blue", "red"]], [["red", "green", "dots"]], [["dots", "blue", "plain", "blue"]]],
        run: {
          search: prints(
            "Boozle stops looking after the blue sock",
            { js: "(() => { const i = args[0].indexOf('blue'); return i < 0 ? args[0] : args[0].slice(0, i + 1) })()" },
            {
              empty: "No sock was printed yet. Print the sock inside the for each block.",
              wrong: "`Line ${i+1} says \"${got}\", but it should say \"${want[i]}\". Print each sock, one after the other.`",
              tooFew:
                "`Boozle stopped after ${out.length} of ${want.length} socks. The loop should only stop at the blue sock.`",
              tooMany:
                "`Boozle kept looking after the blue sock. Is the stop loop block inside the if block, and does the if ask for blue?`",
            }
          ),
          stop: usesCode(
            "Boozle uses the stop loop block",
            /break/,
            "Use the stop loop block inside the if block, so the loop ends early."
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [
        main(fun("main", undefined, { params: [{ name: "socks", type: "array<string>" }], paramsEditable: false })),
      ],
      drawer: [
        drawer(forEach("sock")),
        drawer(print()),
        drawer(when()),
        drawer(compare(undefined, "==")),
        drawer(stopLoop()),
        drawer(text()),
      ],
      solution: [
        main(
          fun(
            "main",
            forEach(
              "sock",
              variable("socks"),
              steps(print(variable("sock")), when(compare(variable("sock"), "==", value("blue")), stopLoop()))
            ),
            { params: [{ name: "socks", type: "array<string>" }], paramsEditable: false }
          )
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "leftovers",
    order: 75,
    title: "What is left over",
    description: "Find out which numbers are even",
    color: "#fdffb6",
    character: "scale",
    // scene: Boozle and Mo splitting cookies, one cookie left on the plate
    story:
      "Mo and I share cookies, one for you, one for me. With 7 cookies, one is left over.\n\n" +
      "The math block has one more operator: **%**. It gives the **remainder**, what is left after dividing. So **7 % 2** is **1**, and **8 % 2** is **0**. A number is **even** when nothing is left over.\n\n" +
      "Use an **if/else** block with **number % 2 == 0**. Print **even** if it is true, and **odd** if not.",
    goal: "Print even when number % 2 is 0, otherwise print odd.",
    hints: [
      "Take the if/else block. Its question is a comparison with a math block on the left.",
      "The math block is number % 2, and it is compared with 0. Switch the math block to % if it shows another sign.",
      "Print even in the first part and odd in the else part.",
    ],
    tests: [
      {
        args: [[4], [7], [0], [10], [13]],
        run: {
          evenOdd: prints(
            "Boozle tells even numbers from odd numbers",
            { js: "[args[0] % 2 === 0 ? 'even' : 'odd']" },
            {
              empty: "Nothing was printed yet. Print even or odd, depending on the number.",
              wrong:
                "`${args[0]} is ${args[0] % 2 === 0 ? 'even' : 'odd'}, but Boozle said ${got}. Is the question number % 2 == 0?`",
              tooMany: "`Boozle said even and odd together. Only one of them should be printed.`",
            }
          ),
          remainder: usesCode(
            "Boozle uses the % block",
            /kute\.remainder\(|%/,
            "Try the % block: number % 2 is what is left over after dividing by 2."
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [main(fun("main", undefined, { params: [{ name: "number", type: "int" }], paramsEditable: false }))],
      drawer: [
        drawer(whenElse()),
        drawer(compare(undefined, "==")),
        drawer(math(undefined, "%")),
        drawer(print()),
        drawer(text()),
        drawer(number()),
      ],
      solution: [
        main(
          fun(
            "main",
            when(
              compare(math(variable("number"), "%", value(2)), "==", value(0)),
              print(value("even")),
              print(value("odd"))
            ),
            { params: [{ name: "number", type: "int" }], paramsEditable: false }
          )
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "frog-choir",
    order: 80,
    title: "The frog choir",
    description: "Put loops, ifs and remainders together",
    color: "#b9fbc0",
    character: "celebrate",
    // scene: Three frogs on lily pads singing, notes floating over the pond, Boozle conducting
    story:
      "The frogs at my pond sing in turns, and tonight I conduct them. For each number from **1** to **last**:\n\n" +
      "- a multiple of **3** sings **Ribbit**\n" +
      "- a multiple of **5** sings **Croak**\n" +
      "- a multiple of both sings **Ribbit Croak**\n" +
      "- any other number is just printed\n\n" +
      "Check the both-case first. Everything you learned fits here: a loop, if blocks and the remainder. Make the choir sing.",
    goal: "For each number from 1 to last, print Ribbit, Croak, Ribbit Croak or the number.",
    hints: [
      "Count from 1 to last with the for block. Inside, use if/else blocks, one inside the else part of the other.",
      "A number is a multiple of 3 when number % 3 == 0. Both: use the and block with number % 3 == 0 and number % 5 == 0. Ask this first.",
      "Order: both → Ribbit Croak, else 3 → Ribbit, else 5 → Croak, else print the number.",
    ],
    tests: [
      {
        args: [[15], [9], [30], [1]],
        run: {
          choir: prints(
            "The frogs sing the right song for every number",
            {
              js:
                "Array.from({length: args[0]}, (_, i) => { const n = i + 1; return n % 15 === 0 ? 'Ribbit Croak' : n % 3 === 0 ? 'Ribbit' : n % 5 === 0 ? 'Croak' : String(n) })",
            },
            {
              empty: "The pond is quiet. Add a for block that counts from 1 to last, and print inside.",
              wrong:
                "`Number ${i+1} sang \"${got}\", but it should sing \"${want[i]}\". ${want[i]==='Ribbit Croak' ? 'Multiples of 3 and 5 (like 15) sing both words. Ask for both first.' : 'Check which numbers are multiples of 3 or 5.'}`",
              tooFew: "`The choir stopped after ${out.length} numbers, but it should sing up to ${args[0]}. Does the loop end at last?`",
              tooMany: "`The choir sang ${out.length} lines, but it should be ${args[0]}. Is each number printed only once?`",
            }
          ),
          loop: usesCode("Boozle conducts with a for block", /for \(let \w+ = /, "Use a for block to go through the numbers."),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [main(fun("main", undefined, { params: [{ name: "last", type: "int" }], paramsEditable: false }))],
      drawer: [
        drawer(forRange("number")),
        drawer(whenElse()),
        drawer(compare(undefined, "==")),
        drawer(math(undefined, "%")),
        drawer(and()),
        drawer(print()),
        drawer(text()),
        drawer(number()),
      ],
      solution: [
        main(
          fun(
            "main",
            forRange(
              "number",
              value(1),
              variable("last"),
              when(
                and(
                  compare(math(variable("number"), "%", value(3)), "==", value(0)),
                  compare(math(variable("number"), "%", value(5)), "==", value(0))
                ),
                print(value("Ribbit Croak")),
                when(
                  compare(math(variable("number"), "%", value(3)), "==", value(0)),
                  print(value("Ribbit")),
                  when(
                    compare(math(variable("number"), "%", value(5)), "==", value(0)),
                    print(value("Croak")),
                    print(variable("number"))
                  )
                )
              )
            ),
            { params: [{ name: "last", type: "int" }], paramsEditable: false }
          )
        ),
      ],
    },
  },
]

export default { section, lessons }
