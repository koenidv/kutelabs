import type { Block } from "../blocks/Block"
import type { BlockType } from "../blocks/configuration/BlockType"
import { DataType, kotlinType } from "../blocks/configuration/DataType"
import { returnedBlock } from "../blocks/returnedBlock"
import { DefaultConnectors } from "../connections/DefaultConnectors"

/** Creates a Kotlin string literal. Text entered by the user should never be interpreted as code. */
export function kotlinString(value: unknown): string {
  const escaped = String(value ?? "")
    .replace(/[\\"$]/g, "\\$&")
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "")
    .replace(/\t/g, "\\t")
  return `"${escaped}"`
}

function kotlinDouble(value: unknown): string {
  const text = (Number(value) || 0).toString()
  return /^-?\d+$/.test(text) ? `${text}.0` : text
}

/** Creates a Kotlin literal for a value block */
export function kotlinValue(type: DataType, value: unknown, mutableLists = false): string {
  const list = (item: (it: unknown) => string) =>
    `${mutableLists ? "mutableListOf" : "listOf"}(${((value as unknown[]) ?? []).map(item).join(", ")})`
  switch (type) {
    case DataType.Dynamic:
      return String(value ?? "")
    case DataType.Int:
      return Math.trunc(Number(value) || 0).toString()
    case DataType.Float:
      return kotlinDouble(value)
    case DataType.String:
      return kotlinString(value)
    case DataType.Boolean:
      return value == true ? "true" : "false"
    case DataType.IntArray:
      return list(it => Math.trunc(Number(it) || 0).toString())
    case DataType.FloatArray:
      return list(kotlinDouble)
    case DataType.StringArray:
      return list(kotlinString)
    case DataType.BooleanArray:
      return list(it => (it == true ? "true" : "false"))
    default:
      throw new Error(`Value type ${type} can't be compiled`)
  }
}

/** Kotlin return type of a function block, depending on what is connected to its output */
export function kotlinReturnType(block: Block<BlockType.Function>, mutableLists = false): string {
  const returned = returnedBlock(block)
  if (!returned) return "Unit"
  const type = DefaultConnectors.getValueOrVariableType(returned) ?? DataType.Dynamic
  return kotlinType(type, mutableLists)
}
