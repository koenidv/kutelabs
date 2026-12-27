import type { AnyBlock } from "../../blocks/Block"
import { BlockType } from "../../blocks/configuration/BlockType"
import { DefinedExpressionData } from "../../blocks/configuration/DefinedExpression"

/** Names a block the way it looks in the editor, used by screen readers */
export function describeBlock({ type, data }: AnyBlock): string {
  const values = (data ?? {}) as { [K in "name" | "mode" | "value" | "expression"]?: any }
  const name = values.name || "without a name"
  switch (type) {
    case BlockType.Function:
      return `function ${name}`
    case BlockType.FunctionInvoke:
      return `call ${name}`
    case BlockType.Variable:
      return `variable ${name}`
    case BlockType.VarInit:
      return `create variable ${name}`
    case BlockType.VarSet:
      return values.mode === "+=" ? "change variable" : "set variable"
    case BlockType.Value:
      return `value ${Array.isArray(values.value) ? values.value.join(", ") || "empty list" : String(values.value ?? "") || "empty"}`
    case BlockType.Comment:
      return `note: ${values.value}`
    case BlockType.Expression:
      return DefinedExpressionData[values.expression as keyof typeof DefinedExpressionData].labels.join(" … ")
    case BlockType.Conditional:
      return "if"
    case BlockType.Loop:
      return "loop while"
    case BlockType.Repeat:
      return "repeat"
    case BlockType.ForRange:
      return `count ${name}`
    case BlockType.ForEach:
      return `for each ${name}`
    case BlockType.LogicNot:
      return "not"
    case BlockType.LogicJunction:
    case BlockType.LogicComparison:
    case BlockType.MathOperation:
      return String(values.mode)
    default:
      return String(type)
  }
}
