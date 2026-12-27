import type { AnyBlock, Block } from "../blocks/Block"
import {
  ComparisonOperatorTypeCompatibility,
  LogicComparisonOperator,
  MathOperation,
  type BlockDataExpression,
  type BlockDataFunctionReference,
  type BlockDataMathOperation,
  type BlockDataVariableSet,
  type BlockDataVariable,
} from "../blocks/configuration/BlockData"
import { BlockType } from "../blocks/configuration/BlockType"
import {
  DataType,
  isArrayType,
  simpleTypeFromArrayType,
} from "../blocks/configuration/DataType"
import {
  DefinedExpressionData,
  type DefinedExpression,
} from "../blocks/configuration/DefinedExpression"
import { Connector } from "./Connector"
import { ConnectorRole } from "./ConnectorRole"
import { ConnectorType } from "./ConnectorType"

export class DefaultConnectors {
  private static beforeAfter() {
    return [this.before(), this.after()]
  }
  static byBlockType(type: BlockType, expression?: DefinedExpression): Connector[] {
    switch (type) {
      case BlockType.Function:
        return [DefaultConnectors.inner()]
      case BlockType.Expression:
        if (!expression) return this.beforeAfter()
        const { kind, inputs } = DefinedExpressionData[expression]
        const position =
          kind === "value"
            ? [this.extender()]
            : kind === "jump"
              ? [this.before()]
              : this.beforeAfter()
        return [...position, ...inputs.map(() => DefaultConnectors.typedInput())]
      case BlockType.Repeat:
      case BlockType.ForEach:
        return [...this.beforeAfter(), DefaultConnectors.inner(), DefaultConnectors.typedInput()]
      case BlockType.ForRange:
        return [
          ...this.beforeAfter(),
          DefaultConnectors.inner(),
          DefaultConnectors.typedInput(),
          DefaultConnectors.typedInput(),
        ]
      case BlockType.VarInit:
        return [...this.beforeAfter(), DefaultConnectors.variableInitInput()]
      case BlockType.VarSet:
        return [
          ...this.beforeAfter(),
          DefaultConnectors.innerVariable(),
          DefaultConnectors.variableSetInput(),
        ]
      case BlockType.Conditional:
        return [
          ...this.beforeAfter(),
          DefaultConnectors.conditionalExtension(),
          DefaultConnectors.conditionalTrue(),
        ]
      case BlockType.Loop:
        return [
          ...this.beforeAfter(),
          DefaultConnectors.inner(),
          DefaultConnectors.conditionalExtension(),
        ]
      case BlockType.Value:
      case BlockType.Variable:
      case BlockType.FunctionInvoke:
        return [DefaultConnectors.extender()]
      case BlockType.LogicNot:
        return [DefaultConnectors.extender(), DefaultConnectors.conditionalExtension()]
      case BlockType.LogicJunction:
        return [
          DefaultConnectors.extender(),
          DefaultConnectors.conditionalInput(),
          DefaultConnectors.conditionalInput(),
        ]
      case BlockType.LogicComparison:
        return [
          DefaultConnectors.extender(),
          DefaultConnectors.comparisonInput(),
          DefaultConnectors.comparisonInput(),
        ]
      case BlockType.MathOperation:
        return [
          DefaultConnectors.extender(),
          DefaultConnectors.typedInput(),
          DefaultConnectors.typedInput(),
        ]
      default:
        return []
    }
  }

  static internal() {
    return new Connector(ConnectorType.Internal)
  }

  static before() {
    return new Connector(ConnectorType.Before, ConnectorRole.Default, [
      remote => remote.type === ConnectorType.After && remote.role === ConnectorRole.Default,
      remote => remote.type === ConnectorType.Inner,
      (remote, local) => local.role === ConnectorRole.Input && remote.role === ConnectorRole.Input,
    ])
  }

  static after() {
    return new Connector(ConnectorType.After, ConnectorRole.Default, [
      remote => remote.type === ConnectorType.Before && remote.role === ConnectorRole.Default,
    ])
  }

  static inputExtension() {
    return new Connector(ConnectorType.Extension, ConnectorRole.Input, [
      remote => remote.type === ConnectorType.Before && remote.role === ConnectorRole.Input,
    ])
  }

  /** Input that checks if the connected value fits, depending on the block and the position of the input */
  static typedInput() {
    return new Connector(ConnectorType.Extension, ConnectorRole.Input, [
      (remote, local) => {
        if (remote.type !== ConnectorType.Before || remote.role !== ConnectorRole.Input)
          return false
        const type = this.getValueOrVariableType(remote.parentBlock)
        if (type === null) return false
        if (!local.parentBlock || type === undefined || type === DataType.Dynamic) return true
        return this.isAccepted(local.parentBlock, local, type)
      },
    ])
  }

  private static isAccepted(block: AnyBlock, connector: Connector, type: DataType): boolean {
    const index = block.connectors.inputExtensions.indexOf(connector)
    const isNumber = type === DataType.Int || type === DataType.Float
    switch (block.type) {
      case BlockType.Repeat:
      case BlockType.ForRange:
        return type === DataType.Int
      case BlockType.ForEach:
        return isArrayType(type)
      case BlockType.MathOperation:
        return (
          isNumber ||
          (type === DataType.String &&
            (block.data as BlockDataMathOperation).mode === MathOperation.Add)
        )
      case BlockType.Expression: {
        const { inputs } = DefinedExpressionData[(block.data as BlockDataExpression).expression]
        const expected = inputs[index]
        const first = index > 0 ? this.getValueOrVariableType(block.inputs[0] ?? null) : null
        switch (expected) {
          case undefined:
          case "any":
            return true
          case "number":
            return isNumber
          case "convertible":
            return isNumber || type === DataType.String
          case "list":
            return isArrayType(type)
          case "item":
            return !first || !isArrayType(first) || simpleTypeFromArrayType(first) === type
          case "same":
            return !first || first === DataType.Dynamic ? isNumber : first === type
          default:
            return type === expected
        }
      }
      default:
        return true
    }
  }

  static variableInitInput() {
    return new Connector(ConnectorType.Extension, ConnectorRole.Input, [
      (remote, local) => {
        if (remote.type !== ConnectorType.Before || remote.role !== ConnectorRole.Input)
          return false
        if (!local.parentBlock?.data || !remote.parentBlock) return false
        const localType = (local.parentBlock.data as { type?: DataType }).type
        return this.isAssignable(this.getValueOrVariableType(remote.parentBlock), localType)
      },
    ])
  }

  static variableSetInput() {
    return new Connector(ConnectorType.Extension, ConnectorRole.Input, [
      (remote, local) => {
        if (
          remote.type !== ConnectorType.Before ||
          remote.role !== ConnectorRole.Input ||
          !local.parentBlock ||
          !remote.parentBlock
        )
          return false

        const variableData = local.parentBlock.inners[0]?.data as BlockDataVariable
        if (!variableData || !variableData.name) return true

        const localType = variableData.variableHelper?.deref()?.getVariableType(variableData.name)
        if (!localType) return true // not known yet while blocks are loading
        const { mode } = local.parentBlock.data as BlockDataVariableSet
        if (mode === "+=" && localType === DataType.String) return true
        return this.isAssignable(this.getValueOrVariableType(remote.parentBlock), localType)
      },
    ])
  }

  /** @param type type of the assigned value; undefined if it's not known yet, null if there is no value */
  private static isAssignable(type: DataType | null | undefined, to: DataType | undefined) {
    if (type === null) return false
    return type === undefined || type === DataType.Dynamic || to === DataType.Dynamic || type === to
  }

  static conditionalExtension() {
    return new Connector(ConnectorType.Extension, ConnectorRole.Conditional, [
      remote => {
        if (remote.type !== ConnectorType.Before || remote.role !== ConnectorRole.Input)
          return false
        return this.isAssignable(this.getValueOrVariableType(remote.parentBlock), DataType.Boolean)
      },
    ])
  }

  /** This input has the same functionality as @see conditionalExtension, but functions as input instead of Conditional role */
  static conditionalInput() {
    return new Connector(ConnectorType.Extension, ConnectorRole.Input, [
      remote => {
        if (remote.type !== ConnectorType.Before || remote.role !== ConnectorRole.Input)
          return false
        return this.isAssignable(this.getValueOrVariableType(remote.parentBlock), DataType.Boolean)
      },
    ])
  }

  static comparisonInput() {
    return new Connector(ConnectorType.Extension, ConnectorRole.Input, [
      (remote, local) => {
        if (remote.type !== ConnectorType.Before || remote.role !== ConnectorRole.Input)
          return false

        const remoteType = this.getValueOrVariableType(remote.parentBlock)
        if (remoteType === null) return false

        if (
          !local.parentBlock?.data ||
          !("mode" in local.parentBlock.data) ||
          !local.parentBlock.data.mode
        )
          return false
        const compat =
          ComparisonOperatorTypeCompatibility[
            local.parentBlock.data.mode as LogicComparisonOperator
          ]
        if (!compat) return true
        return remoteType === undefined || compat.includes(remoteType) || remoteType === DataType.Dynamic
      },
    ])
  }

  static output() {
    return new Connector(ConnectorType.Extension, ConnectorRole.Output, [
      remote => remote.type === ConnectorType.Before && remote.role === ConnectorRole.Input,
    ])
  }

  static conditionalTrue() {
    return new Connector(ConnectorType.Inner, ConnectorRole.If_True, [
      remote => remote.type === ConnectorType.Before && remote.role === ConnectorRole.Default,
    ])
  }

  static conditionalFalse() {
    return new Connector(ConnectorType.Inner, ConnectorRole.If_False, [
      remote => remote.type === ConnectorType.Before && remote.role === ConnectorRole.Default,
    ])
  }

  static extender() {
    return new Connector(ConnectorType.Before, ConnectorRole.Input, [
      remote => remote.role === ConnectorRole.Input && remote.type !== ConnectorType.Before,
      remote => remote.role === ConnectorRole.Conditional && remote.type !== ConnectorType.Before,
      remote => remote.role === ConnectorRole.Output,
    ])
  }

  static inner() {
    return new Connector(ConnectorType.Inner, ConnectorRole.Inner, [
      remote => remote.type === ConnectorType.Before && remote.role === ConnectorRole.Default,
    ])
  }

  static innerVariable() {
    return new Connector(ConnectorType.Inner, ConnectorRole.Input, [
      remote => {
        if (remote.type !== ConnectorType.Before || remote.role !== ConnectorRole.Input || remote.parentBlock?.type !== BlockType.Variable)
          return false
        const data = remote.parentBlock.data as BlockDataVariable
        if (!data.variableHelper) return true // this should only occur on initialization
        return data.variableHelper.deref()?.getVariableMutable(data.name) ?? false
      }
    ])
  }

  static root() {
    return new Connector(ConnectorType.Internal, ConnectorRole.Root)
  }
  static drawer() {
    return new Connector(ConnectorType.Internal, ConnectorRole.Drawer)
  }

  static getValueOrVariableType(block: AnyBlock | null): DataType | null | undefined {
    if (block == null) return null
    const data = block.data
    if (data == null) return null
    if (block.type === BlockType.FunctionInvoke) {
      const { functionHelper, name } = data as BlockDataFunctionReference
      return functionHelper?.deref()?.getReturnType(name)
    }
    if (block.type === BlockType.Variable) {
      const { variableHelper, name } = data as BlockDataVariable
      return variableHelper?.deref()?.getVariableType(name)
    }
    if (block.type === BlockType.Expression) return this.getExpressionType(block)
    if ("type" in data && block.type !== BlockType.MathOperation) return data.type
    if (block.type === BlockType.MathOperation) {
      return DefaultConnectors.determineMathBlockVariableType(
        block as Block<BlockType.MathOperation>
      )
    }
    return null
  }

  private static getExpressionType(block: AnyBlock): DataType | null | undefined {
    const { output } = DefinedExpressionData[(block.data as BlockDataExpression).expression]
    if (!output) return null
    if (output !== "item" && output !== "same") return output
    const first = this.getValueOrVariableType(block.inputs[0] ?? null) ?? undefined
    if (output === "same" || !first) return first
    return isArrayType(first) ? simpleTypeFromArrayType(first) : undefined
  }

  static determineMathBlockVariableType(
    block: Block<BlockType.MathOperation>
  ): DataType | undefined {
    const typeA = block.inputs[0]?.let(it => this.getValueOrVariableType(it)) ?? null
    const typeB = block.inputs[1]?.let(it => this.getValueOrVariableType(it)) ?? null

    if (typeA === DataType.String || typeB === DataType.String) return DataType.String
    if (typeA == null || typeB == null) return undefined
    if (typeA === typeB) return typeA
    if (typeA === DataType.Float || typeB === DataType.Float) return DataType.Float
    if (typeA === DataType.Dynamic || typeB === DataType.Dynamic) return DataType.Dynamic
    return DataType.Int
  }
}
