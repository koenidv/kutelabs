import {
  at, check, create, drawer, fun, join, lock, main, print, prints, set, setBlock, steps, value, variable,
  type Lesson, type Section,
} from "./_imports"

const section: Section = {
  id: "variables",
  order: 200,
  title: "Remembering things",
  description: "Give a name to what the program needs to remember",
}

const lessons: Lesson[] = [
  {
    section: section.id,
    id: "vera",
    order: 10,
    title: "A box with a name",
    description: "Put a number into a box and read it back",
    color: "#f9dbbd",
    character: "box",
    // scene: Boozle at the snack counter, three apples in a box with a label
    story:
      "I keep my snacks in a box with a label, so I always know where they are.\n\n" +
      "A program needs a box like that too. It is called a **variable**: a name for something the program remembers.\n\n" +
      "Take the turquoise **variable** block from the drawer on the left and put it into **main**. Name it **snacks** and put the number **3** inside. Then add a **print** block and print the pink **snacks** block.",
    goal: "Create a variable called snacks with the number 3 and print it.",
    hints: [
      "The variable block goes into main. Type snacks into its first field.",
      "Put a number block into the second field of the variable block and type 3.",
      "Below the variable block, add a print block. Put the pink snacks block into it, then press run.",
    ],
    tests: [
      {
        args: [[]],
        run: {
          printVar: check(
            "Boozle shows the number of snacks",
            `if(!/\\b(let|var|const)\\s+snacks\\b/.test(code))return "There is no variable called snacks yet. Put the turquoise variable block into main and name it snacks.";` +
              `if(out.length===0)return "Nothing was printed yet. Add a print block below the variable block, then run.";` +
              `if(out[0].trim()!=="3")return \`The Output say "\${out[0]}", but they should say 3. Is the number 3 inside the variable?\`;` +
              `if(out.length>1)return "More than one line was printed. One print block is enough.";return true;`
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [main(fun("main", undefined, { paramsEditable: false }))],
      drawer: [
        drawer(create("variable", "int", undefined, { nameEditable: true, typeEditable: false }), 1),
        drawer(value(0, "int", { editable: true }), 1),
        drawer(print()),
      ],
      solution: [
        main(fun("main", steps(create("snacks", "int", value(3, "int")), print(variable("snacks"))), { paramsEditable: false })),
      ],
    },
  },
  {
    section: section.id,
    id: "updating",
    order: 20,
    title: "A new score",
    description: "Replace what is in the box",
    color: "#c7ceea",
    character: "scale",
    // scene: Boozle holding up a scoreboard, frogs in a row on lily pads cheering
    story:
      "The frog choir has a score. Right now it is 5, but after the last song the judges give them 8.\n\n" +
      "You can **set** a variable to a new value. The old value is gone, and the box holds the new one.\n\n" +
      "Take a **set** block from the drawer. Put the pink **score** block into its middle and the number **8** into its side. Then print the score.",
    goal: "Set score to 8 and print it.",
    hints: [
      "The set block goes into main, right below the score variable.",
      "Put the pink score block into the hole in the middle of the set block, and the 8 block next to it.",
      "Below the set block, add a print block with the pink score block, then press run.",
    ],
    tests: [
      {
        args: [[]],
        run: {
          newScore: prints(
            "The frogs get their new score",
            ["8"],
            {
              empty: "Nothing was printed yet. Add a print block below the set block, then run.",
              wrong:
                "`The Output say \"${out[0]}\", but the new score is 8. Did the set block run before the print block?`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [
        main(
          fun("main", lock(create("score", "int", lock(value(5, "int", { editable: false }), true), { nameEditable: false, typeEditable: false })), {
            paramsEditable: false,
          })
        ),
      ],
      drawer: [drawer(setBlock(), 1), drawer(value(8, "int", { editable: false }), 1), drawer(print(), 1)],
      solution: [
        main(
          fun(
            "main",
            steps(
              create("score", "int", value(5, "int", { editable: false })),
              set("score", value(8, "int", { editable: false })),
              print(variable("score"))
            ),
            { paramsEditable: false }
          )
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "counting-up",
    order: 25,
    title: "Add a few more",
    description: "Change a number by adding to it",
    color: "#e2f0cb",
    character: "counter",
    // scene: Boozle at the pond edge with a small pile of pebbles, holding three more
    story:
      "I collect pebbles by the pond. I have 4, and I just found 3 more.\n\n" +
      "Setting the number to 7 works, but it is easier to say how much to **add**. The set block can do that: its **+=** mode means _change by_ and adds to what the box already holds.\n\n" +
      "Take the set block from the drawer, make sure it says **+=**, and add **3** to the pebbles. Then print the pebbles.",
    goal: "Add 3 to pebbles with the += block and print it.",
    hints: [
      "Put the set block below the pebbles variable. It needs to say += in the middle.",
      "Put the pink pebbles block into the middle of the set block and the 3 block next to it.",
      "Add a print block below the set block with the pink pebbles block. It should print 7.",
    ],
    tests: [
      {
        args: [[]],
        run: {
          morePebbles: prints(
            "Boozle counts 7 pebbles",
            ["7"],
            {
              empty: "Nothing was printed yet. Add a print block below the set block, then run.",
              wrong:
                "`The Output say \"${out[0]}\", but Boozle should have 7 pebbles. Does the set block say += and add 3?`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [
        main(
          fun("main", lock(create("pebbles", "int", lock(value(4, "int", { editable: false }), true), { nameEditable: false, typeEditable: false })), {
            paramsEditable: false,
          })
        ),
      ],
      drawer: [drawer(setBlock("+="), 1), drawer(value(3, "int", { editable: false }), 1), drawer(print(), 1)],
      solution: [
        main(
          fun(
            "main",
            steps(
              create("pebbles", "int", value(4, "int", { editable: false })),
              set("pebbles", value(3, "int", { editable: false }), "+="),
              print(variable("pebbles"))
            ),
            { paramsEditable: false }
          )
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "inputs",
    order: 30,
    title: "A message from outside",
    description: "Programs can receive a value when they start",
    color: "#ffadc4",
    character: "mailbox",
    // scene: Boozle at a mailbox, a letter with a number on it
    story:
      "Kit is planning the party and sends me a note with the number of guests.\n\n" +
      "Programs can get notes like that too. The value arrives when the program starts and is called an **input**. Here the input is called **guests**. You find it as a pink block, and you can read it like any variable, but you cannot change it.\n\n" +
      "Print the number of **guests** from the note.",
    goal: "Print the input guests.",
    hints: [
      "Look at the orange main block. It tells you that guests comes in.",
      "Add a print block to main. The pink guests block is ready to use.",
      "Put the pink guests block into the print block, then press run.",
    ],
    tests: [
      {
        args: [[3], [0], [12], [7]],
        run: {
          printInput: prints(
            "Boozle repeats the number of guests",
            { js: "[args[0]]" },
            {
              empty: "Nothing was printed yet. Print the pink guests block.",
              wrong:
                "`With ${args[0]} guests the Output say \"${got}\". Print the guests block, not a number you typed.`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [main(fun("main", undefined, { params: [{ name: "guests", type: "int" }], paramsEditable: false }))],
      drawer: [drawer(print(), 1)],
      solution: [
        main(fun("main", print(variable("guests")), { params: [{ name: "guests", type: "int" }], paramsEditable: false })),
      ],
    },
  },
  {
    section: section.id,
    id: "types",
    order: 40,
    title: "Boxes that fit",
    description: "Text, numbers and yes or no",
    color: "#b6ffc8",
    character: "types",
    // scene: Boozle with three differently shaped boxes: round, square, and a switch
    story:
      "Not every box holds everything. Each variable has a **type**, and it only fits values of that type.\n\n" +
      "**Text** is words, like toast. A **number** is a whole number, like 4. **True or false** says yes or no.\n\n" +
      "The three variables in **main** are empty. Drag each loose value to the variable it fits, then print all three variables.",
    goal: "Fill each variable with the value that fits it and print all three.",
    hints: [
      "The variable names tell you the type: snack holds text, bites a number, hungry true or false.",
      "Put toast into snack, 4 into bites and true into hungry. A wrong value will not snap in.",
      "Below the three variables add three print blocks, one for each pink variable block.",
    ],
    tests: [
      {
        args: [[]],
        run: {
          allThree: check(
            "Boozle shows text, a number and true",
            `const want=["toast","4","true"];` +
              `if(out.length===0)return "Nothing was printed yet. Fill the three variables, then print each one.";` +
              `for(const w of want)if(!out.some(l=>l.trim().toLowerCase()===w))return \`The Output do not show "\${w}" yet. Is it in the right variable and printed?\`;` +
              `if(out.length>3)return "More than three lines were printed. One print block per variable is enough.";return true;`
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [
        main(
          fun(
            "main",
            steps(
              lock(create("snack", "string", undefined, { nameEditable: false, typeEditable: false })),
              lock(create("bites", "int", undefined, { nameEditable: false, typeEditable: false })),
              lock(create("hungry", "boolean", undefined, { nameEditable: false, typeEditable: false }))
            ),
            { paramsEditable: false }
          )
        ),
        at(520, 60, value("toast", "string", { editable: false })),
        at(520, 160, value(4, "int", { editable: false })),
        at(520, 260, value(true, "boolean", { editable: false })),
      ],
      drawer: [drawer(print(), 3)],
      solution: [
        main(
          fun(
            "main",
            steps(
              create("snack", "string", value("toast", "string", { editable: false })),
              create("bites", "int", value(4, "int", { editable: false })),
              create("hungry", "boolean", value(true, "boolean", { editable: false })),
              print(variable("snack")),
              print(variable("bites")),
              print(variable("hungry"))
            ),
            { paramsEditable: false }
          )
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "types-quiz",
    order: 50,
    title: "Which type fits?",
    description: "Three quick questions about types",
    color: "#b8a9f8",
    character: "quiz",
    language: "none",
    // scene: Boozle with a pencil behind one horn, a clipboard
    story:
      "Time for a short quiz. I will ask which **type** fits a value: text, number, or true or false.\n\n" +
      "Take your time. If an answer is not right, I will tell you why, so every answer teaches something.",
    goal: "Answer the three questions.",
    tests: [{ args: [[]], run: {} }],
    editor: {
      type: "quiz",
      questions: [
        {
          question: "Which type fits the word toast?",
          options: [
            { text: "Text", correct: true, explanation: "Right. Words and letters are text, so toast fits a text variable." },
            { text: "Number", explanation: "Not quite. A number holds amounts like 4, not words." },
            { text: "True or false", explanation: "Not quite. True or false only answers yes or no questions." },
          ],
        },
        {
          question: "Which type fits the number of pebbles, like 7?",
          options: [
            { text: "Number", correct: true, explanation: "Right. A whole number like 7 fits a number variable." },
            { text: "Text", explanation: "Not quite. Text is for words. A number you want to count with is a number." },
            { text: "True or false", explanation: "Not quite. True or false cannot say how many there are." },
          ],
        },
        {
          question: "Boozle asks: is the toaster on? Which type fits the answer?",
          options: [
            { text: "True or false", correct: true, explanation: "Right. A yes or no answer is true or false." },
            { text: "Number", explanation: "Not quite. The answer is yes or no, not an amount." },
            { text: "Text", explanation: "Not quite. You could write yes as text, but true or false is made for this." },
          ],
        },
      ],
    },
  },
  {
    section: section.id,
    id: "joining-text",
    order: 60,
    title: "A card for Kit",
    description: "Join pieces of text into one message",
    color: "#ffd9a0",
    character: "tape",
    // scene: Boozle at the table writing a birthday card, balloons behind
    story:
      "Kit's party is today, and I want to write a card for every guest.\n\n" +
      "The **join** block sticks two pieces together into one text. A piece can be typed text or a variable. Each guest arrives as the input **friend**.\n\n" +
      "Print a greeting that joins the text **Happy birthday, ** (with a space after the comma), the pink **friend** block, and the text **!**. For Mo it should read: Happy birthday, Mo!",
    goal: "Print Happy birthday, followed by the name of the friend and a !.",
    hints: [
      "Put a join block into the print block. It has two holes.",
      "A join block can go into the hole of another join block, so you can glue three pieces together.",
      "Join the text Happy birthday, with a space, then friend, then !. Press run to check each guest.",
    ],
    tests: [
      {
        args: [["Mo"], ["Kit"], ["Ada"], ["Sam"]],
        run: {
          card: prints(
            "Boozle writes a birthday card for every guest",
            { js: "['Happy birthday, '+args[0]+'!']" },
            {
              empty: "Nothing was printed yet. Print a join block with your greeting.",
              wrong:
                "`For ${args[0]} the card says \"${got}\", but it should say \"Happy birthday, ${args[0]}!\". Check the space after the comma and the ! at the end.`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [main(fun("main", undefined, { params: [{ name: "friend", type: "string" }], paramsEditable: false }))],
      drawer: [drawer(print(), 1), drawer(join()), drawer(value("", "string", { placeholder: "text" }))],
      solution: [
        main(
          fun("main", print(join(value("Happy birthday, "), variable("friend"), value("!"))), {
            params: [{ name: "friend", type: "string" }],
            paramsEditable: false,
          })
        ),
      ],
    },
  },
]

export default { section, lessons }
