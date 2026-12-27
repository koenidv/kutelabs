/**
 * Authoring helpers for lessons. Lessons are written as TypeScript in `sections/*.ts`
 * and written to `app/src/content/challenges/**` as JSON by `build.ts`:
 *
 *   bun app/test/lessons/author/build.ts
 *
 * The JSON files are what the app and `lessons.test.ts` read, this only makes writing them bearable.
 */

type Block = {
  type: string
  data?: any
  draggable?: boolean
  elsebranch?: boolean
  connectedBlocks?: any[]
}
export type { Block }

const connect = (on: string, block?: Block) => ({ on, ...block })
const inputs = (values: Block[], on = "input") => values.map(it => connect(on, it))

/** Chains blocks, so each one follows the previous one */
export const steps = (...blocks: Block[]): Block => {
  const [first, ...rest] = blocks
  if (rest.length === 0) return first
  return {
    ...first,
    connectedBlocks: [...(first.connectedBlocks ?? []), connect("after", steps(...rest))],
  }
}

/** Makes a block (and everything connected to it, if `deep`) impossible to drag away */
export const lock = <T extends Block>(block: T, deep = false): T => ({
  ...block,
  draggable: false,
  connectedBlocks: block.connectedBlocks?.map(it => (deep ? lock(it, true) : it)),
})

// values, variables

type ValueType =
  | "int"
  | "float"
  | "string"
  | "boolean"
  | "array<int>"
  | "array<float>"
  | "array<string>"
  | "array<boolean>"
  | "dynamic"

/**
 * A value block. The type is worked out from the value (a number is an int, pass "float" for decimals).
 * In the drawer, `editable: false` shows the value and the learner can't change it.
 */
export const value = (
  it: any,
  type?: ValueType,
  extra: { editable?: boolean; placeholder?: string } = {}
): Block => ({
  type: "value",
  data: {
    type:
      type ??
      (typeof it === "string"
        ? "string"
        : typeof it === "boolean"
          ? "boolean"
          : Array.isArray(it)
            ? typeof it[0] === "string"
              ? "array<string>"
              : typeof it[0] === "boolean"
                ? "array<boolean>"
                : "array<int>"
            : "int"),
    value: it,
    ...extra,
  },
})
/** A value block the learner fills in, shown empty in the drawer */
export const blank = (type: ValueType, placeholder?: string): Block => ({
  type: "value",
  data: { type, value: type == "string" || type == "dynamic" ? "" : type == "boolean" ? false : 0, placeholder },
})
export const variable = (name: string): Block => ({ type: "variable", data: { name } })
export const create = (
  name: string,
  type: ValueType,
  it?: Block,
  extra: { mutable?: boolean; nameEditable?: boolean; typeEditable?: boolean } = {}
): Block => ({
  type: "variable_init",
  data: { name, type, ...extra },
  connectedBlocks: it ? inputs([it]) : undefined,
})
export const set = (name: string, it?: Block, mode?: "=" | "+="): Block => ({
  type: "variable_set",
  data: mode ? { mode } : undefined,
  connectedBlocks: [connect("inner", variable(name)), ...(it ? [connect("input", it)] : [])],
})
/** A variable_set for the drawer or to be filled in by the learner */
export const setBlock = (mode?: "=" | "+="): Block => ({
  type: "variable_set",
  data: mode ? { mode } : undefined,
})

// operations (see DefinedExpression.ts)

export const op = (expression: string, ...values: Block[]): Block => ({
  type: "expression",
  data: { expression },
  connectedBlocks: inputs(values),
})
export const print = (it?: Block) => op("Println", ...(it ? [it] : []))
export const run = (it?: Block) => op("Run", ...(it ? [it] : []))
export const ret = (it?: Block) => op("Return", ...(it ? [it] : []))
export const stopLoop = () => op("Break")
export const nextRound = () => op("Continue")
export const join = (...parts: Block[]): Block =>
  parts.length <= 2
    ? op("Join", ...parts)
    : op("Join", parts[0], join(...parts.slice(1)))
/**
 * Editable Kotlin code as a step
 * @param lines height of the code field
 */
export const code = (kt: string, lines = 1): Block => ({
  type: "expression",
  data: {
    expression: "Custom",
    customExpression: { kt },
    editable: { lang: "kt", linesHeight: lines > 1 ? lines : undefined, maxLines: lines > 1 ? lines : undefined },
  },
})
/** Editable Kotlin code as a value, e.g. inside a print block */
export const codeValue = (kt: string): Block => ({
  type: "value",
  data: { type: "dynamic", value: kt, editable: true },
})

// maths, logic

export const math = (a: Block | undefined, operator: "+" | "-" | "*" | "/" | "%", b?: Block): Block => ({
  type: "math_operation",
  data: { operator },
  connectedBlocks: inputs([a, b].filter(Boolean) as Block[]),
})
export const compare = (
  a: Block | undefined,
  mode: "==" | "!=" | "<" | "<=" | ">" | ">=",
  b?: Block
): Block => ({
  type: "logic_comparison",
  data: { mode },
  connectedBlocks: inputs([a, b].filter(Boolean) as Block[], "comparisonInput"),
})
export const and = (a?: Block, b?: Block): Block => ({
  type: "logic_junction",
  data: { mode: "and" },
  connectedBlocks: inputs([a, b].filter(Boolean) as Block[], "conditionalInput"),
})
export const or = (a?: Block, b?: Block): Block => ({
  type: "logic_junction",
  data: { mode: "or" },
  connectedBlocks: inputs([a, b].filter(Boolean) as Block[], "conditionalInput"),
})
export const not = (a?: Block): Block => ({
  type: "logic_not",
  connectedBlocks: a ? [connect("conditional", a)] : undefined,
})

// structure

export const when = (condition?: Block, then?: Block, otherwise?: Block): Block => ({
  type: "conditional",
  elsebranch: otherwise !== undefined,
  connectedBlocks: [
    ...(condition ? [connect("conditional", condition)] : []),
    ...(then ? [connect("ifTrue", then)] : []),
    ...(otherwise ? [connect("ifFalse", otherwise)] : []),
  ],
})
/** An if block with the else part, still empty */
export const whenElse = (): Block => ({ type: "conditional", elsebranch: true })
export const loopWhile = (condition?: Block, body?: Block): Block => ({
  type: "loop",
  connectedBlocks: [
    ...(condition ? [connect("conditional", condition)] : []),
    ...(body ? [connect("inner", body)] : []),
  ],
})
export const repeat = (times?: Block, body?: Block): Block => ({
  type: "repeat",
  connectedBlocks: [
    ...(times ? [connect("input", times)] : []),
    ...(body ? [connect("inner", body)] : []),
  ],
})
export const forRange = (name: string, from?: Block, to?: Block, body?: Block): Block => ({
  type: "for_range",
  data: { name },
  connectedBlocks: [
    ...inputs([from, to].filter(Boolean) as Block[]),
    ...(body ? [connect("inner", body)] : []),
  ],
})
export const forEach = (name: string, list?: Block, body?: Block): Block => ({
  type: "for_each",
  data: { name },
  connectedBlocks: [
    ...(list ? [connect("input", list)] : []),
    ...(body ? [connect("inner", body)] : []),
  ],
})
export const call = (name: string, ...args: Block[]): Block => ({
  type: "function_invoke",
  data: { name },
  connectedBlocks: inputs(args),
})
export const fun = (
  name: string,
  body?: Block | null,
  options: {
    params?: { name: string; type: ValueType }[]
    output?: Block
    nameEditable?: boolean
    paramsEditable?: boolean
  } = {}
): Block => ({
  type: "function",
  data: {
    name,
    params: options.params ?? [],
    ...(options.nameEditable === undefined ? {} : { nameEditable: options.nameEditable }),
    ...(options.paramsEditable === undefined ? {} : { paramsEditable: options.paramsEditable }),
  },
  connectedBlocks: [
    ...(body ? [connect("inner", body)] : []),
    ...(options.output ? [connect("output", options.output)] : []),
  ],
})
export const comment = (
  text: string,
  options: { fontSize?: number; rotation?: number; borderColor?: string } = {}
): Block => ({
  type: "comment",
  data: { value: text, backgroundColor: "transparent", ...options },
  draggable: false,
})

// placing blocks

export type Placed = { block: Block; coordinates: { x: number; y: number } }
/** Position of the main function: visible without scrolling */
export const MAIN_AT = { x: 60, y: 40 }
export const at = (x: number, y: number, block: Block): Placed => ({
  block,
  coordinates: { x, y },
})
/** Places the block where the main function should be */
export const main = (block: Block): Placed => at(MAIN_AT.x, MAIN_AT.y, block)

/** A drawer entry. count: how often it can be used, -1 for always */
export const drawer = (block: Block, count = -1): Block & { count: number } => ({
  ...block,
  count,
})

// lessons

export type TestCase = { description: string; function: string }
export type TestSet = { args: any[][]; run: Record<string, TestCase> }
export type Quiz = {
  question: string
  options: { text: string; correct?: true; explanation: string }[]
}

export type Lesson = {
  section: string
  id: string
  order: number
  title: string
  /** Shown on the lesson map, one short teaser */
  description: string
  color: string
  /** Name of a drawing in app/src/assets/characters, e.g. "loop". Try not to repeat one within a section */
  character: string
  /** Markdown shown next to the editor, about 40 to 90 words */
  story: string
  goal?: string
  hints?: string[]
  confetti?: boolean
  language?: "js" | "kt" | "unset" | "none"
  appFeatures?: string[]
  tests?: TestSet[]
  /** Images shown in the story, only needed for lessons that keep one of the old drawings */
  imageEnd?: { src: string; alt: string }
  editor:
    | {
        type: "mixed"
        start: Placed[]
        /** Omit to hide the drawer */
        drawer?: (Block & { count?: number })[]
        mainFunction?: string
        invisibleCode?: { js?: string; kt?: string }
        solution: Placed[]
      }
    | {
        type: "code"
        initialValue: string
        entrypoint?: string
        argnames?: string[]
        invisibleCode?: string
        solution: string
      }
    | { type: "quiz"; questions: Quiz[] }
    | { type: "postcard"; [key: string]: any }
}

export type Section = { id: string; character?: string; order: number; title: string; description?: string; devOnly?: boolean }

const PUBLISHED = "2024-01-01T00:00:00Z"

export function lessonToJson(it: Lesson) {
  const isMixed = it.editor.type == "mixed"
  const language = it.language ?? (it.editor.type == "code" ? "kt" : isMixed ? "js" : "none")
  const e = it.editor
  const editor =
    e.type == "mixed"
      ? {
          type: "mixed",
          initialBlocks: e.start,
          ...(e.drawer ? { initialDrawerBlocks: e.drawer } : { hideDrawer: true }),
          ...(e.invisibleCode ? { invisibleCode: e.invisibleCode } : {}),
          mainFunction: e.mainFunction ?? "main",
        }
      : e.type == "code"
        ? {
            type: "code",
            initialValue: e.initialValue,
            invisibleCode: e.invisibleCode ?? "",
            entrypoint: e.entrypoint ?? "main",
            ...(e.argnames ? { argnames: e.argnames } : {}),
          }
        : e
  const solution =
    e.type == "mixed" ? { initialBlocks: e.solution } : e.type == "code" ? { code: e.solution } : undefined
  return {
    $schema: "../../../schema/challenge.schema.json",
    story: {
      order: it.order,
      title: it.title,
      description: it.description,
      published: PUBLISHED,
      color: it.color,
      character: it.character,
      ...(it.imageEnd ? { imageEnd: it.imageEnd } : {}),
      dialog: { static: it.story },
      confetti: it.confetti ?? true,
    },
    ...(it.goal ? { goal: it.goal } : {}),
    ...(it.hints ? { hints: it.hints } : {}),
    environment: { language, ...(it.appFeatures ? { appFeatures: it.appFeatures } : { appFeatures: [] }) },
    tests: it.tests ?? [{ args: [[]], run: {} }],
    ...(solution ? { solution } : {}),
    editor,
  }
}

export function sectionToJson(it: Section) {
  return {
    $schema: "../../../schema/section.schema.json",
    order: it.order,
    title: it.title,
    ...(it.description ? { description: it.description } : {}),
    ...(it.character ? { character: it.character } : {}),
    ...(it.devOnly ? { devOnly: true } : {}),
  }
}
