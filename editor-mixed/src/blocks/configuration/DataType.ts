export enum DataType {
  Int = "int",
  Float = "float",
  String = "string",
  Boolean = "boolean",

  IntArray = "array<int>",
  FloatArray = "array<float>",
  StringArray = "array<string>",
  BooleanArray = "array<boolean>",

  Dynamic = "dynamic",
  FunctionReference = "functiion_reference",
  FunctionInvokation = "function_invokation",
}

export type SimpleDataType = Extract<
  DataType,
  DataType.Int | DataType.Float | DataType.String | DataType.Boolean
>

export function isArrayType(type: DataType): boolean {
  return type == DataType.IntArray || type == DataType.FloatArray || type == DataType.StringArray || type == DataType.BooleanArray
}
export function simpleTypeFromArrayType(type: DataType): SimpleDataType {
  switch (type) {
    case DataType.IntArray:
      return DataType.Int
    case DataType.FloatArray:
      return DataType.Float
    case DataType.StringArray:
      return DataType.String
    case DataType.BooleanArray:
      return DataType.Boolean
    default:
      throw new Error(`Type ${type} is not an array type`)
  }
}

export type TsTypeByDataType<T extends DataType> = T extends DataType.Int
  ? number
  : T extends DataType.Float
    ? number
    : T extends DataType.String
      ? string
      : T extends DataType.Boolean
        ? boolean
        : T extends DataType.IntArray
          ? number[]
          : T extends DataType.FloatArray
            ? number[]
            : T extends DataType.StringArray
              ? string[]
              : T extends DataType.BooleanArray
                ? boolean[]
                : T extends DataType.Dynamic
                  ? any
                  : never

/** Kotlin type names, used both for display and in generated code */
export const DataTypeNames: Record<DataType, string> = {
  [DataType.Int]: "Int",
  [DataType.Float]: "Double", // decimal numbers are doubles by default in Kotlin
  [DataType.String]: "String",
  [DataType.Boolean]: "Boolean",
  [DataType.IntArray]: "List<Int>",
  [DataType.FloatArray]: "List<Double>",
  [DataType.StringArray]: "List<String>",
  [DataType.BooleanArray]: "List<Boolean>",
  [DataType.Dynamic]: "Any?",
  [DataType.FunctionReference]: "Any?",
  [DataType.FunctionInvokation]: "Any?",
}

/**
 * Kotlin name of a type
 * @param mutableLists whether lists can be changed
 */
export function kotlinType(type: DataType, mutableLists = false): string {
  return mutableLists && isArrayType(type) ? `Mutable${DataTypeNames[type]}` : DataTypeNames[type]
}

/** Types a user can choose from */
export const SelectableDataTypes: DataType[] = [
  DataType.Int,
  DataType.Float,
  DataType.String,
  DataType.Boolean,
  DataType.IntArray,
  DataType.FloatArray,
  DataType.StringArray,
  DataType.BooleanArray,
]
