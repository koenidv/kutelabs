import {
  and, at, blank, compare, drawer, fun, main, not, or, print, prints, value, variable, when, whenElse,
  type Block,
  type Lesson, type Section,
} from "./_imports"

const section: Section = {
  id: "decisions",
  order: 300,
  title: "Making decisions",
  description: "Let the program choose what to do",
}

const mainWith = (params: { name: string; type: "int" | "string" | "boolean" }[], body?: Block): Block =>
  fun("main", body, { params, paramsEditable: false })

const lessons: Lesson[] = [
  {
    section: section.id,
    id: "true-or-false",
    order: 10,
    title: "True or false?",
    description: "Ask a question and get a yes or no",
    color: "#c8e6a0",
    character: "scale",
    // scene: Boozle holding a big green check mark in one hand and a red cross in the other
    story:
      "Sometimes I want to know something about the pond, like: are there more than 5 frogs tonight?\n\n" +
      "A **comparison** block asks a question like that. It looks at two things and answers either **true** or **false**. Try the **>** block, which means _is bigger than_. There is also **<**, _is smaller than_.\n\n" +
      "Put a **print** block into **main**. Then take a comparison block from the drawer, check that it says **>**, hook up **frogs** on the left, type **5** on the right, and put it into the print block.",
    goal: "Print whether frogs is bigger than 5.",
    hints: [
      "Start with the print block inside main. The comparison block fits into its hole.",
      "On the left of the comparison goes the frogs variable, on the right goes a number block with 5.",
      "The block should read: frogs > 5. Try different numbers of frogs and see how the answer changes.",
    ],
    tests: [
      {
        args: [[3], [5], [6], [20]],
        run: {
          answer: prints(
            "Boozle finds out if there are more than 5 frogs",
            { js: "[args[0] > 5]" },
            {
              empty: "Nothing was printed yet. Put the comparison block into a print block inside main.",
              wrong:
                "`With ${args[0]} frogs the answer should be ${args[0] > 5}, but it says ${got}. Does the block say frogs > 5?`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [main(mainWith([{ name: "frogs", type: "int" }]))],
      drawer: [drawer(print(), 1), drawer(compare(undefined, ">"), 1), drawer(blank("int", "number"), 1)],
      solution: [
        main(mainWith([{ name: "frogs", type: "int" }], print(compare(variable("frogs"), ">", value(5))))),
      ],
    },
  },
  {
    section: section.id,
    id: "if",
    order: 20,
    title: "If it is cold",
    description: "Do something only when it makes sense",
    color: "#9cd8ff",
    character: "umbrella",
    // scene: Boozle at the window, snow outside, pulling the hoodie over the horns
    story:
      "I only wear my hoodie when it is cold.\n\n" +
      "The **if** block does that: the blocks inside it only run **if** its question is answered with _yes_. Otherwise the computer skips them and moves on.\n\n" +
      "Put an **if** block into **main**, hook up the finished question, and inside print **Hoodie on!**. The temperature comes in as an input called **temperature**.",
    goal: "Print Hoodie on! only when the temperature is below 10.",
    hints: [
      "The if block goes into main. The question block fits into the if block's top slot.",
      "Put the print block inside the if block, not below it.",
      "Print Hoodie on! inside the if block. Warm days should print nothing at all.",
    ],
    tests: [
      {
        args: [[5], [20], [9], [10]],
        run: {
          hoodie: prints(
            "Boozle puts the hoodie on only when it is cold",
            { js: "args[0] < 10 ? ['Hoodie on!'] : []" },
            {
              empty: "Boozle stays cold. Print Hoodie on! inside the if block.",
              tooMany:
                "`At ${args[0]} degrees Boozle does not need the hoodie. Is the print block inside the if block?`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [
        main(fun("main", undefined, { params: [{ name: "temperature", type: "int" }], paramsEditable: false })),
        at(
          420,
          60,
          compare(variable("temperature"), "<", value(10, "int", { editable: false }))
        ),
      ],
      drawer: [drawer(when(), 1), drawer(print()), drawer(value("", "string", { placeholder: "text" }))],
      solution: [
        main(
          fun("main", when(compare(variable("temperature"), "<", value(10, "int", { editable: false })), print(value("Hoodie on!"))), {
            params: [{ name: "temperature", type: "int" }],
            paramsEditable: false,
          })
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "else",
    order: 30,
    title: "Otherwise...",
    description: "Choose between two things to do",
    color: "#b5ead7",
    character: "sleepy",
    // scene: Boozle by the pond, half the frogs singing on lily pads, half asleep with tiny nightcaps
    story:
      "The frogs in my pond sing when the water is warm. When it is cold, they go to sleep.\n\n" +
      "That is two choices, and the **if/else** block handles both: the top part runs if the answer is _yes_, and the **else** part runs if it is _no_. Exactly one of them always runs.\n\n" +
      "Put the **if/else** block into **main** and use the finished question. In the first part print **Croak**. In the **else** part print **Zzz**.",
    goal: "Print Croak when temperature is above 15, otherwise print Zzz.",
    hints: [
      "The if/else block goes into main. The question block fits into its top slot.",
      "Put one print block in the top part and one in the else part.",
      "Top part: print Croak. Else part: print Zzz.",
    ],
    tests: [
      {
        args: [[20], [10], [15], [16]],
        run: {
          choir: prints(
            "The frogs sing when it is warm and sleep when it is cold",
            { js: "args[0] > 15 ? ['Croak'] : ['Zzz']" },
            {
              empty: "Nothing was printed yet. Put print blocks into both parts of the if/else block.",
              wrong:
                "`At ${args[0]} degrees the pond should say ${args[0] > 15 ? 'Croak' : 'Zzz'}, but it says ${got}. Check which part each print block is in.`",
              tooMany:
                "`At ${args[0]} degrees only one thing should be printed, but ${out.length} lines came out. Is one print block outside the if/else block?`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [
        main(mainWith([{ name: "temperature", type: "int" }])),
        at(420, 60, compare(variable("temperature"), ">", value(15, "int", { editable: false }))),
      ],
      drawer: [drawer(whenElse(), 1), drawer(print(), 2), drawer(value("", "string", { placeholder: "text" }), 2)],
      solution: [
        main(
          mainWith(
            [{ name: "temperature", type: "int" }],
            when(
              compare(variable("temperature"), ">", value(15, "int", { editable: false })),
              print(value("Croak")),
              print(value("Zzz"))
            )
          )
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "else-if",
    order: 40,
    title: "More than two choices",
    description: "Gold, silver or bronze? Chain your questions",
    color: "#ffdac1",
    character: "crossroads",
    // scene: Boozle on a podium with a medal around the neck, three steps of different heights
    story:
      "Kit and I race snails. Pip is slow, but still gets a medal: gold, silver or bronze, depending on the **score**.\n\n" +
      "Three results need two questions. Ask the first one. If the answer is _no_, the **else** part asks the second question, using another **if/else** block put right inside it. Like a path that splits again.\n\n" +
      "Build it: score above 80 prints **Gold**, score above 40 prints **Silver**, anything else prints **Bronze**. Both questions are ready on the right.",
    goal: "Print Gold above 80, Silver above 40, otherwise Bronze.",
    hints: [
      "Put the first if/else (score > 80) into main. Its else part is where the second if/else goes.",
      "The second if/else asks score > 40. Its top part prints Silver, its else part prints Bronze.",
      "Top: Gold. Inside else: if score > 40 then Silver, else Bronze.",
    ],
    tests: [
      {
        args: [[95], [81], [80], [60], [41], [40], [5]],
        run: {
          medal: prints(
            "Pip gets the right medal for every score",
            { js: "[args[0] > 80 ? 'Gold' : args[0] > 40 ? 'Silver' : 'Bronze']" },
            {
              empty: "Nothing was printed yet. Put an if/else block into main and print a medal in each part.",
              wrong:
                "`With a score of ${args[0]} the medal should be ${want[0]}, but it says ${got}. Check the questions: above 80 is Gold, above 40 is Silver.`",
              tooMany:
                "`With a score of ${args[0]} only one medal should be printed, but there are ${out.length} lines. Is a print block outside the else part?`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [
        main(mainWith([{ name: "score", type: "int" }])),
        at(420, 60, compare(variable("score"), ">", value(80, "int", { editable: false }))),
        at(420, 160, compare(variable("score"), ">", value(40, "int", { editable: false }))),
      ],
      drawer: [drawer(whenElse(), 2), drawer(print(), 3), drawer(value("", "string", { placeholder: "text" }), 3)],
      solution: [
        main(
          mainWith(
            [{ name: "score", type: "int" }],
            when(
              compare(variable("score"), ">", value(80, "int", { editable: false })),
              print(value("Gold")),
              when(
                compare(variable("score"), ">", value(40, "int", { editable: false })),
                print(value("Silver")),
                print(value("Bronze"))
              )
            )
          )
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "comparing",
    order: 50,
    title: "The magic word",
    description: "Is it the same? Check numbers and words",
    color: "#e2c2ff",
    character: "mailbox",
    // scene: Boozle's round front door with a small window, an eye peeking out
    story:
      "My door opens only for friends who know the magic word, which is **kiwi**.\n\n" +
      "To check for a word, use the comparison block with **==**. It means _is exactly the same as_, and it works for numbers and for text. Its opposite is **!=**, _is not the same as_. Two more are **<=** (_smaller or equal_) and **>=** (_bigger or equal_).\n\n" +
      "Take an **if/else** block and a comparison block. Switch it to **==**, compare **word** with the text **kiwi**. If it matches, print **Come in**, otherwise print **Go away**.",
    goal: "Print Come in if word is kiwi, otherwise print Go away.",
    hints: [
      "Put the if/else block into main. Click the symbol on the comparison block to change it to ==.",
      "Put the word variable on the left of the comparison and a text block with kiwi on the right.",
      "If word == kiwi: print Come in. Else: print Go away. Remember: = is not the same as ==.",
    ],
    tests: [
      {
        args: [["kiwi"], ["apple"], ["Kiwi!"], [""], ["kiwis"]],
        run: {
          door: prints(
            "The door opens only for the magic word",
            { js: "args[0] == 'kiwi' ? ['Come in'] : ['Go away']" },
            {
              empty: "Nothing was printed yet. Print Come in or Go away, depending on the word.",
              wrong:
                "`When the word is \"${args[0]}\" the door should say ${args[0] == 'kiwi' ? 'Come in' : 'Go away'}, but it says ${got}. Does the comparison check word == kiwi?`",
              tooMany: "`Only one message should be printed, but there are ${out.length} lines. Is a print block outside the if/else?`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [main(mainWith([{ name: "word", type: "string" }]))],
      drawer: [
        drawer(whenElse(), 1),
        drawer(compare(undefined, "=="), 1),
        drawer(print(), 2),
        drawer(value("", "string", { placeholder: "text" }), 3),
      ],
      solution: [
        main(
          mainWith(
            [{ name: "word", type: "string" }],
            when(compare(variable("word"), "==", value("kiwi")), print(value("Come in")), print(value("Go away")))
          )
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "and",
    order: 60,
    title: "This and that",
    description: "Two things must both be true",
    color: "#ffb7c5",
    character: "machine",
    // scene: Boozle at a little machine with two switches that both have to be flipped
    story:
      "Kit's party at the pond happens only on **Saturday** and only when the sun is out. If one of the two is missing, we stay home.\n\n" +
      "The **and** block joins two questions. It says _yes_ only when **both** are _yes_. The sun question is a ready-made true or false input called **sunny**. The Saturday question is waiting on the right.\n\n" +
      "Build an **if** with an **and** block: when it is Saturday and sunny, print **Party**.",
    goal: "Print Party only when day is Saturday and it is sunny.",
    hints: [
      "Put an if block into main. The and block goes into its top slot.",
      "Into the and block go two things: the day == Saturday question, and the sunny variable.",
      "if (day == Saturday and sunny) then print Party. Nothing is printed on other days.",
    ],
    tests: [
      {
        args: [["Saturday", true], ["Saturday", false], ["Monday", true], ["Monday", false]],
        run: {
          party: prints(
            "Kit's party happens only on a sunny Saturday",
            { js: "args[0] == 'Saturday' && args[1] ? ['Party'] : []" },
            {
              empty: "`On a sunny Saturday the party should be printed. Is the and block in the if block?`",
              tooMany:
                "`On ${args[0]}, with sunny being ${args[1]}, there should be no party. Both things have to be true.`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [
        main(
          mainWith([
            { name: "day", type: "string" },
            { name: "sunny", type: "boolean" },
          ])
        ),
        at(420, 60, compare(variable("day"), "==", value("Saturday", "string", { editable: false }))),
      ],
      drawer: [drawer(when(), 1), drawer(and(), 1), drawer(print(), 1), drawer(value("", "string", { placeholder: "text" }), 1)],
      solution: [
        main(
          mainWith(
            [
              { name: "day", type: "string" },
              { name: "sunny", type: "boolean" },
            ],
            when(
              and(compare(variable("day"), "==", value("Saturday", "string", { editable: false })), variable("sunny")),
              print(value("Party"))
            )
          )
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "or",
    order: 65,
    title: "This or that",
    description: "Only one of two things needs to be true",
    color: "#c7ceea",
    character: "toolbox",
    // scene: Boozle with two different keys, one in each hand, either opens the shed
    story:
      "I take a blanket along when it is cold. I also take it when it is windy, even on a warm day.\n\n" +
      "The **or** block is different from **and**: it says _yes_ when **at least one** of its two questions is _yes_. Both can be _yes_ too.\n\n" +
      "The cold question is ready on the right. **windy** is a true or false input. Build an **if** with an **or** block, and print **Blanket** when it is colder than 10 or windy.",
    goal: "Print Blanket when temperature is below 10 or it is windy.",
    hints: [
      "Put an if block into main and an or block into its top slot.",
      "The or block takes the cold question and the windy variable.",
      "if (temperature < 10 or windy) then print Blanket.",
    ],
    tests: [
      {
        args: [[5, false], [20, true], [5, true], [20, false], [10, false]],
        run: {
          blanket: prints(
            "Boozle takes a blanket when it is cold or windy",
            { js: "args[0] < 10 || args[1] ? ['Blanket'] : []" },
            {
              empty:
                "`At ${args[0]} degrees with windy being ${args[1]}, Boozle needs the blanket. Is the or block in the if block?`",
              tooMany:
                "`At ${args[0]} degrees with windy being ${args[1]}, no blanket is needed. Did you use and instead of or?`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [
        main(
          mainWith([
            { name: "temperature", type: "int" },
            { name: "windy", type: "boolean" },
          ])
        ),
        at(420, 60, compare(variable("temperature"), "<", value(10, "int", { editable: false }))),
      ],
      drawer: [drawer(when(), 1), drawer(or(), 1), drawer(print(), 1), drawer(value("", "string", { placeholder: "text" }), 1)],
      solution: [
        main(
          mainWith(
            [
              { name: "temperature", type: "int" },
              { name: "windy", type: "boolean" },
            ],
            when(
              or(compare(variable("temperature"), "<", value(10, "int", { editable: false })), variable("windy")),
              print(value("Blanket"))
            )
          )
        ),
      ],
    },
  },
  {
    section: section.id,
    id: "not",
    order: 70,
    title: "Not so fast",
    description: "Turn a yes into a no",
    color: "#f6d6ad",
    character: "stop",
    // scene: Boozle holding a red stop sign, a dark cloud behind
    story:
      "I love playing outside, but not in the rain. The input **raining** is true on rainy days.\n\n" +
      "The **not** block turns an answer around: _yes_ becomes _no_, and _no_ becomes _yes_. So **not raining** is true on a dry day.\n\n" +
      "Put an **if** block into **main** and use a **not** block with **raining** inside it. When it is _not_ raining, print **Play outside**.",
    goal: "Print Play outside only when it is not raining.",
    hints: [
      "Put an if block into main. The not block goes into its top slot.",
      "Put the raining variable into the not block.",
      "if (not raining) then print Play outside. On rainy days nothing is printed.",
    ],
    tests: [
      {
        args: [[false], [true]],
        run: {
          dry: prints(
            "Boozle plays outside when it is not raining",
            { js: "args[0] ? [] : ['Play outside']" },
            {
              empty: "It is dry, so Boozle wants to play. Put raining into a not block, and that into the if block.",
              tooMany: "It is raining, so nothing should be printed. Is raining inside the not block?",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [main(mainWith([{ name: "raining", type: "boolean" }]))],
      drawer: [drawer(when(), 1), drawer(not(), 1), drawer(print(), 1), drawer(value("", "string", { placeholder: "text" }), 1)],
      solution: [
        main(mainWith([{ name: "raining", type: "boolean" }], when(not(variable("raining")), print(value("Play outside"))))),
      ],
    },
  },
  {
    section: section.id,
    id: "ticket-price",
    order: 80,
    title: "The ticket booth",
    description: "Put it all together: how much is a ticket?",
    color: "#ffe29a",
    character: "celebrate",
    // scene: Boozle in a tiny ticket booth with a striped roof, a queue of frogs and Pip
    story:
      "I run the ticket booth at the pond fair, and I need a program to tell me the price, using the visitor's **age**.\n\n" +
      "Children under **4** get in free, so the price is **0**. Children under **13** and people **65 or older** pay **5**. Everyone else pays **10**.\n\n" +
      "That is three prices, so chain two **if/else** blocks, and use **or** for the 5 case. Print only the price, as a number. Everything you need is in the drawer.",
    goal: "Print 0 under 4, 5 under 13 or at 65 and older, otherwise 10.",
    hints: [
      "Ask the free question first (age < 4). Its else part holds a second if/else for the 5 case.",
      "The 5 case needs an or block with two questions: age < 13 and age >= 65.",
      "if age < 4: 0. Else if (age < 13 or age >= 65): 5. Else: 10.",
    ],
    tests: [
      {
        args: [[2], [3], [4], [12], [13], [30], [64], [65], [80]],
        run: {
          price: prints(
            "Every visitor pays the right price",
            { js: "[args[0] < 4 ? 0 : (args[0] < 13 || args[0] >= 65) ? 5 : 10]" },
            {
              empty: "Nothing was printed yet. Print the price as a number.",
              wrong:
                "`For age ${args[0]} the price should be ${args[0] < 4 ? 0 : (args[0] < 13 || args[0] >= 65) ? 5 : 10}, but it says ${got}. Check the borders: under 4 is free, under 13 pays 5, 65 and older pays 5.`",
              tooMany: "`Only one price should be printed, but there are ${out.length} lines. Is a print block outside its if/else part?`",
            }
          ),
        },
      },
    ],
    editor: {
      type: "mixed",
      start: [main(mainWith([{ name: "age", type: "int" }]))],
      drawer: [
        drawer(whenElse(), 2),
        drawer(compare(undefined, "<"), 3),
        drawer(or(), 1),
        drawer(print(), 3),
        drawer(blank("int", "number"), 6),
      ],
      solution: [
        main(
          mainWith(
            [{ name: "age", type: "int" }],
            when(
              compare(variable("age"), "<", value(4)),
              print(value(0)),
              when(
                or(compare(variable("age"), "<", value(13)), compare(variable("age"), ">=", value(65))),
                print(value(5)),
                print(value(10))
              )
            )
          )
        ),
      ],
    },
  },
]

export default { section, lessons }
