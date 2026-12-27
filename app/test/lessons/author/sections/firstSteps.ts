import {
  at, check, create, fun, justRun, lock, main, prints, print, steps, value, variable, drawer,
  type Lesson, type Section,
} from "./_imports"

const section: Section = {
  id: "first-steps",
  order: 100,
  title: "First steps",
  description: "Make the computer do things, one step at a time",
}

const lessons: Lesson[] = [
  {
    section: section.id,
    id: "what-happened",
    order: 10,
    title: "What just happened?",
    description: "A tiny program, block by block",
    color: "#b5ead7",
    character: "blocks",
    // scene: Boozle pointing at a tower of colorful blocks
    story:
      "This is a tiny program, and I want you to meet its blocks.\n\n" +
      "The orange **main** block is where the program starts. Inside it, a turquoise block **remembers** my name, Boozle. The **print** block below writes that name to the **Output**. The pink block with the word _name_ points back to what was remembered.\n\n" +
      "You do not need to change anything. Just press **run** and watch the Output.",
    goal: "Press run and look at the Output.",
    hints: [
      "Everything is ready. You do not have to move any block.",
      "Find the run button, the play symbol, and press it.",
      "After running, open the Output and look for the name Boozle.",
    ],
    tests: [justRun("Boozle runs the tiny program")],
    editor: {
      type: "mixed",
      start: [
        main(
          fun(
            "main",
            steps(
              lock(create("name", "string", lock(value("Boozle"), true), { nameEditable: false, typeEditable: false })),
              lock(print(lock(variable("name"), true)))
            ),
            { output: lock(variable("name"), true), nameEditable: false, paramsEditable: false }
          )
        ),
      ],
      solution: [
        main(
          fun(
            "main",
            steps(create("name", "string", value("Boozle")), print(variable("name"))),
            { output: variable("name"), nameEditable: false, paramsEditable: false }
          )
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "hello-world",
    order: 20,
    title: "Your first program",
    description: "Every programmer starts by saying hello",
    color: "#a59cf3",
    character: "print",
    // scene: Boozle holding a megaphone, a tiny speech bubble coming out
    story:
      "Every programmer starts with the same tiny program: one that says hello.\n\n" +
      "The computer reads the blocks inside **main** from top to bottom. To show a message, use the **print** block. It writes the message in the Output.\n\n" +
      "Take a **print** block and a **text** block from the drawer on the left. Put the print block into **main**, the text block into the print block, and type **Hello World**.",
    goal: "Print the text Hello World.",
    hints: [
      "Start with the print block. It goes inside the orange main block.",
      "The text block fits into the hole of the print block. Type your message into it.",
      "Type Hello World into the text block, then press run.",
    ],
    tests: [
      {
        args: [[]],
        run: {
          printHello: check(
            "Boozle says Hello World",
            `if(out.length===0)return "Nothing was printed yet. Add a print block to main, then press run.";` +
              `if(!out.some(l=>/hello\\s*,?\\s*world/i.test(l)))return \`You printed "\${out[0]}". Boozle is waiting for Hello World.\`;return true;`
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [main(fun("main"))],
      drawer: [drawer(print()), drawer(value("", "string", { placeholder: "text" }))],
      solution: [main(fun("main", print(value("Hello World"))))],
    },
  },
  {
    section: section.id,
    id: "order-of-steps",
    order: 30,
    title: "One step after another",
    description: "Boozle makes toast, but the steps got mixed up",
    color: "#ffd166",
    character: "order",
    // scene: Boozle next to a toaster, a slice of toast popping up, jam jar on the table
    story:
      "I want toast with jam, but my steps got mixed up.\n\n" +
      "A computer does exactly what the blocks say, **one after the other, from top to bottom**. If the order is wrong, the result is wrong too. Nobody wants jam on a plate and toast in the toaster.\n\n" +
      "Drag the three loose blocks into **main**, so I make my toast in a sensible order.",
    goal: "Put the three steps in the right order.",
    hints: [
      "Think about what you do first when you make toast.",
      "The bread has to be toasted before it gets jam.",
      "Toast the bread, spread the jam, eat the toast.",
    ],
    tests: [
      {
        args: [[]],
        run: {
          order: prints(
            "Boozle makes toast in the right order",
            ["Toast bread", "Add jam", "Eat toast"],
            {
              empty: "Nothing happened yet. Drag the loose blocks into main, then press run.",
              wrong:
                "`Step ${i+1} is \"${got}\". Does that really come ${i==0?'first':i==1?'second':'last'}?`",
              tooFew: "`Only ${out.length} of the 3 steps are in main. Drag the other ones in too.`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [
        main(fun("main")),
        at(420, 110, print(value("Eat toast", "string", { editable: false }))),
        at(420, 40, print(value("Add jam", "string", { editable: false }))),
        at(420, 180, print(value("Toast bread", "string", { editable: false }))),
      ],
      solution: [
        main(
          fun(
            "main",
            steps(
              print(value("Toast bread", "string", { editable: false })),
              print(value("Add jam", "string", { editable: false })),
              print(value("Eat toast", "string", { editable: false }))
            )
          )
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "fix-the-countdown",
    order: 40,
    title: "Fix the countdown",
    description: "The rocket counts wrong. Can you find the bug?",
    color: "#ffb7b2",
    character: "bug",
    // scene: Boozle in the garage, the little rocket on the pad, a tiny bug on the control panel
    story:
      "My rocket is ready in the garage, but its countdown has a **bug**. A bug is a mistake in a program, and every programmer finds some. It is nothing to feel bad about.\n\n" +
      "Press **run** and read the Output. The numbers should go 3, 2, 1, and then Liftoff!. Find the line that is wrong and change its number to **1**.",
    goal: "Fix the countdown so it prints 3, 2, 1, Liftoff!",
    hints: [
      "Run the program and read the Output slowly, line by line.",
      "The second 2 does not belong there. Which block prints it?",
      "Click the number in the third print block and type 1.",
    ],
    tests: [
      {
        args: [[]],
        run: {
          countdown: prints(
            "The rocket counts 3, 2, 1 and lifts off",
            ["3", "2", "1", "Liftoff!"],
            {
              empty: "The rocket is silent. Press run and look at the Output.",
              wrong:
                "`Line ${i+1} says \"${got}\", but it should say \"${want[i]}\". Check the number in that print block.`",
              tooFew: "`Only ${out.length} of 4 lines were printed. Did a print block get pulled out of main?`",
            },
            { exact: false }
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
              lock(print(value(3, "int"))),
              lock(print(value(2, "int"))),
              lock(print(value(2, "int"))),
              lock(print(value("Liftoff!", "string", { editable: false })))
            ),
            { nameEditable: false, paramsEditable: false }
          )
        ),
      ],
      solution: [
        main(
          fun(
            "main",
            steps(
              lock(print(value(3, "int"))),
              lock(print(value(2, "int"))),
              lock(print(value(1, "int"))),
              lock(print(value("Liftoff!", "string", { editable: false })))
            ),
            { nameEditable: false, paramsEditable: false }
          )
        ),
      ],
    },
  },
]

export default { section, lessons }
