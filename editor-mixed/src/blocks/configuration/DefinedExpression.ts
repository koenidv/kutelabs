import { DataType } from "./DataType"

export enum DefinedExpression {
  Custom = "Custom",
  Println = "Println",
  Run = "Run",
  Return = "Return",
  Break = "Break",
  Continue = "Continue",

  Join = "Join",
  TextLength = "TextLength",
  TextUppercase = "TextUppercase",
  TextLowercase = "TextLowercase",
  TextContains = "TextContains",
  ToText = "ToText",
  ToInt = "ToInt",
  ToDouble = "ToDouble",

  Round = "Round",
  Min = "Min",
  Max = "Max",
  Random = "Random",

  ListGet = "ListGet",
  ListSize = "ListSize",
  ListContains = "ListContains",
  ListSet = "ListSet",
  ListAdd = "ListAdd",
  ListRemoveAt = "ListRemoveAt",
}

/**
 * What can be connected to an input
 * - number: whole or decimal number
 * - convertible: anything that can be converted to a number
 * - list: any list
 * - item: something that fits into the list on the first input
 * - same: same type as the first input
 */
export type ExpressionInput = DataType | "any" | "number" | "convertible" | "list" | "item" | "same"

export type ExpressionDefinition = {
  /**
   * - statement: a step in the program
   * - jump: a step that nothing can follow, because the program continues somewhere else
   * - value: has a result and is connected to the input of another block
   */
  kind: "statement" | "jump" | "value"
  /** Label in front of each input. Blocks without inputs have a single label. */
  labels: string[]
  inputs: ExpressionInput[]
  /** Type of the result, only for values */
  output?: DataType | "item" | "same"
  /** Code with {{index}} for inputs. Use {{index!}} where only a simple expression is allowed, like in front of a dot. */
  js: string
  kt: string
}

const { Int, Float, String, Boolean } = DataType

/**
 * All built-in operations. The `kute` functions are defined in the compiled JavaScript,
 * they make sure that JavaScript behaves like Kotlin.
 */
export const DefinedExpressionData: Record<DefinedExpression, ExpressionDefinition> = {
  Custom: { kind: "statement", labels: ["code"], inputs: [], js: "", kt: "" },
  Println: {
    kind: "statement",
    labels: ["print"],
    inputs: ["any"],
    js: "console.log({{0}})",
    kt: "println({{0}})",
  },
  Run: { kind: "statement", labels: ["run"], inputs: ["any"], js: "{{0}}", kt: "{{0}}" },
  Return: {
    kind: "jump",
    labels: ["return"],
    inputs: ["any"],
    js: "return {{0}}",
    kt: "return {{0}}",
  },
  Break: { kind: "jump", labels: ["stop loop"], inputs: [], js: "break", kt: "break" },
  Continue: { kind: "jump", labels: ["next round"], inputs: [], js: "continue", kt: "continue" },

  // the Kotlin code for joining text is a string template, see kotlinTemplate
  Join: {
    kind: "value",
    labels: ["join", "and"],
    inputs: ["any", "any"],
    output: String,
    js: "(kute.text({{0}}) + kute.text({{1}}))",
    kt: "",
  },
  TextLength: {
    kind: "value",
    labels: ["length of"],
    inputs: [String],
    output: Int,
    js: "{{0!}}.length",
    kt: "{{0!}}.length",
  },
  TextUppercase: {
    kind: "value",
    labels: ["uppercase"],
    inputs: [String],
    output: String,
    js: "{{0!}}.toUpperCase()",
    kt: "{{0!}}.uppercase()",
  },
  TextLowercase: {
    kind: "value",
    labels: ["lowercase"],
    inputs: [String],
    output: String,
    js: "{{0!}}.toLowerCase()",
    kt: "{{0!}}.lowercase()",
  },
  TextContains: {
    kind: "value",
    labels: ["text", "contains"],
    inputs: [String, String],
    output: Boolean,
    js: "{{0!}}.includes({{1}})",
    kt: "{{0!}}.contains({{1}})",
  },
  ToText: {
    kind: "value",
    labels: ["as text"],
    inputs: ["any"],
    output: String,
    js: "kute.text({{0}})",
    kt: "{{0!}}.toString()",
  },
  ToInt: {
    kind: "value",
    labels: ["as whole number"],
    inputs: ["convertible"],
    output: Int,
    js: "kute.toInt({{0}})",
    kt: "{{0!}}.toInt()",
  },
  ToDouble: {
    kind: "value",
    labels: ["as decimal"],
    inputs: ["convertible"],
    output: Float,
    js: "kute.toDouble({{0}})",
    kt: "{{0!}}.toDouble()",
  },

  Round: {
    kind: "value",
    labels: ["round"],
    inputs: [Float],
    output: Int,
    js: "Math.round({{0}})",
    kt: "{{0!}}.roundToInt()",
  },
  Min: {
    kind: "value",
    labels: ["smaller of", "and"],
    inputs: ["number", "same"],
    output: "same",
    js: "Math.min({{0}}, {{1}})",
    kt: "minOf({{0}}, {{1}})",
  },
  Max: {
    kind: "value",
    labels: ["bigger of", "and"],
    inputs: ["number", "same"],
    output: "same",
    js: "Math.max({{0}}, {{1}})",
    kt: "maxOf({{0}}, {{1}})",
  },
  Random: {
    kind: "value",
    labels: ["random from", "to"],
    inputs: [Int, Int],
    output: Int,
    js: "kute.random({{0}}, {{1}})",
    kt: "({{0!}}..{{1!}}).random()",
  },

  ListGet: {
    kind: "value",
    labels: ["from list", "get item"],
    inputs: ["list", Int],
    output: "item",
    js: "kute.get({{0}}, {{1}})",
    kt: "{{0!}}[{{1}}]",
  },
  ListSize: {
    kind: "value",
    labels: ["size of"],
    inputs: ["list"],
    output: Int,
    js: "{{0!}}.length",
    kt: "{{0!}}.size",
  },
  ListContains: {
    kind: "value",
    labels: ["list", "contains"],
    inputs: ["list", "item"],
    output: Boolean,
    js: "{{0!}}.includes({{1}})",
    kt: "{{0!}}.contains({{1}})",
  },
  ListSet: {
    kind: "statement",
    labels: ["in list", "set item", "to"],
    inputs: ["list", Int, "item"],
    js: "kute.set({{0}}, {{1}}, {{2}})",
    kt: "{{0!}}[{{1}}] = {{2}}",
  },
  ListAdd: {
    kind: "statement",
    labels: ["to list", "add"],
    inputs: ["list", "item"],
    js: "{{0!}}.push({{1}})",
    kt: "{{0!}}.add({{1}})",
  },
  ListRemoveAt: {
    kind: "statement",
    labels: ["from list", "remove item"],
    inputs: ["list", Int],
    js: "kute.removeAt({{0}}, {{1}})",
    kt: "{{0!}}.removeAt({{1}})",
  },
}

/** Operations that change a list, which is only possible with mutable lists in Kotlin */
export const ListMutations = [
  DefinedExpression.ListSet,
  DefinedExpression.ListAdd,
  DefinedExpression.ListRemoveAt,
]

/**
 * Inserts inputs into the code of an operation
 * @param simple the input is used where only a simple expression is allowed
 */
export function fillTemplate(
  template: string,
  input: (index: number, simple: boolean) => string
): string {
  return template.replace(/{{(\d)(!?)}}/g, (_, index: string, simple: string) =>
    input(Number(index), simple === "!")
  )
}
