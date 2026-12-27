export enum BlockType {
  Root = "root",
  Function = "function",
  FunctionInvoke = "function_invoke",
  Expression = "expression",
  Value = "value",
  Variable = "variable",
  VarInit = "variable_init",
  VarSet = "variable_set",
  Loop = "loop",
  Repeat = "repeat",
  ForRange = "for_range",
  ForEach = "for_each",
  Conditional = "conditional",
  LogicNot = "logic_not",
  LogicJunction = "logic_junction",
  LogicComparison = "logic_comparison",
  MathOperation = "math_operation",
  Comment = "comment",
}

/** Blocks that create a variable, these all have a name, type and mutability */
export function createsVariable(type: BlockType): boolean {
  return type === BlockType.VarInit || type === BlockType.ForRange || type === BlockType.ForEach
}
