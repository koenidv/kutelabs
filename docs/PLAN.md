# Finishing kutelabs

> scratch from scratch. a cute way to learn kotlin.

The original capstone state is preserved, untouched, on the branch `archive/capstone-original`.
All of this work happens on `feat/finish-kutelabs`.

## What "finished" means

A child who has never coded opens the site, meets Boozle, and within a minute has made something
happen. They keep going because every step is short, friendly and rewarding. Along the way the
blocks visibly turn into Kotlin, until they are writing real Kotlin without noticing the jump.
Nothing they meet on the way is a placeholder, a debug screen or a dead button.

## Where the project stood

**Good, and kept:** the block editor and its data structure, the neobrutalist look, Boozle, the
lesson format, the sandboxed runner, the kangaroo / frog / snail speed buttons.

**Missing**

- The core promise, "blocks start to turn into regular code, one by one", existed only in the README
- Most of the language: the only loop is `while`, lists can be created but not used, and there is no
  way to work with text, round or pick a number, chain conditions, or leave a loop or function early
- Lessons stop after variables; the rest of the path is debugging material
- "wip" landing page, "todo" lesson texts, "I'll draw smt nice" art, a random stock photo
- The multiple choice editor, hints, and any way to undo, reset or keep block work

**Broken**

| Area   | Problem                                                                                          |
| ------ | ------------------------------------------------------------------------------------------------ |
| Runner | Pausing the timeout replaces its promise, so infinite loops are never stopped after one highlight |
| Runner | `${...}` and backslashes in learner text are evaluated while the script is being built            |
| App    | Pressing stop aborts a shared controller, so every later Kotlin run fails                         |
| App    | The code editor's reset button does nothing; edits within 2s of each other are not saved          |
| App    | Loading progress while signed in crashes (`{completedIds}` is read as an array)                   |
| App    | Invalid block code leaves the lesson stuck in "running"                                           |
| Editor | Kotlin loops spin forever and `if` bodies race the code after them (promise chaining)             |
| Editor | Blocks after a loop are dropped; quotes in text break the program; `5 / 2` gives `2.5`            |
| Editor | `operator` on math blocks is ignored; variables can't start from an expression                   |
| Server | The Clerk webhook is unauthenticated: anyone could delete any user                               |
| Server | Transpiling fails completely without a PostHog key; a test error goes to Sentry on every start    |
| Server | Deleting a user with progress violates a foreign key; saving a name never responds                |

## Plan

### 1. Solid ground
Fix everything in the table, each with a regression test where it can be tested.

### 2. Blocks become Kotlin
- A compiler that writes the Kotlin a person would write, shown live next to the blocks
- Rework the executable Kotlin output onto coroutines, so loops, branches and calls run in order
- Lessons that mix blocks with editable code, bridging to the pure code editor

### 3. A language worth learning
The lessons can only teach what the engine can do, so this comes before writing them.

- **Loops:** `repeat`, `for` over a range or a list, `break`, `continue`
- **Lists:** get, set, add, remove, size, contains (including mutable lists)
- **Text:** joining and templates, length, upper / lowercase, contains, converting to and from numbers
- **Maths:** remainder, negative numbers, rounding, min / max, random
- **Decisions:** `else if` chains (`when` was left out: as a block, it's harder to read than `else if`)
- **Functions:** early `return`, and calling a function as a step without using its result
- **Variables:** `+=` style changes, types worked out from the value

Built-in operations are described in one table (inputs, result type, JavaScript, Kotlin), so adding
another one doesn't need a new block type. A feature is done when it has a block, checks its input
types, runs the same in JavaScript and Kotlin, reads like normal Kotlin, and is tested.

Classes, maps, null handling and lambdas are left to the lessons with written code: as blocks they
would make the editor harder to understand for beginners.

### 4. An editor that forgives
- Undo / redo, reset, and block work that survives a reload
- Fix clipped labels and cramped drawer blocks, fit the program into view on small screens
- Mute button, reduced motion, keyboard help

### 5. A complete path
Sections, each with its own character and ending in something to be proud of:

1. **Hello!** – first contact
2. **First steps** – printing, order
3. **Remembering things** – variables, inputs, types
4. **Making decisions** – if / else, comparing, and / or / not
5. **Again and again** – loops
6. **Your own tools** – functions
7. **Blocks melt into code** – mixed blocks and Kotlin
8. **Real Kotlin** – the code editor, up to a small finished program
9. **The postcard**

Every lesson has a goal, checks that explain what is wrong, hints, and a stored reference solution.
CI runs every solution against its own checks, so a lesson that can't be solved can't ship.
Debugging lessons stay available in development only.

### 6. Ultra polished, still cute
- Drawn characters in Boozle's style for every lesson
- A landing page that shows the product by letting you play with it
- A lesson map with progress and "continue where you left off"
- A lesson screen that works on phones; a proper celebration on completion
- 404 page, social preview, self-hosted fonts, page transitions

### 7. Our own accounts (added later)
- Better Auth on the existing server instead of Clerk, with a dialog in the style of the site
- One record for guests and accounts, that moves along when signing in and is never mixed up between people

### 8. Keeping it that way
Unit tests, browser tests over the real path, type checks and lesson checks in CI. Updated docs.

## Deliberately not included
- Pushing or deploying: `release/*` branches deploy to production, that stays a manual decision
- Leaderboards, streaks: pressure isn't cute
- Dependency major upgrades (Astro 6, Tailwind 4): large, risky, invisible to learners
