import type { AnyBlock } from "../../blocks/Block"
import type {
  BlockDataComment,
  BlockDataExpression,
  BlockDataFunction,
  BlockDataFunctionReference,
  BlockDataValue,
  BlockDataVariable,
  BlockDataVariableInit,
} from "../../blocks/configuration/BlockData"
import { BlockType } from "../../blocks/configuration/BlockType"
import { DataType, DataTypeNames } from "../../blocks/configuration/DataType"
import { DefinedExpressionData } from "../../blocks/configuration/DefinedExpression"
import { Connector } from "../../connections/Connector"
import { ConnectorRole } from "../../connections/ConnectorRole"
import { ConnectorType } from "../../connections/ConnectorType"
import type { AnyRegisteredBlock } from "../../registries/RegisteredBlock"
import { Coordinates } from "../../util/Coordinates"
import { BLOCK_DEPTH } from "../blockDepth"
import { HeightProp, SizeProps, WidthProp } from "../SizeProps"
import { BaseLayouter } from "./BaseLayouter"
import { codeWidth, fieldWidth, roundToStuds, textWidth, typeFieldWidth } from "./textWidth"

const MIN_HEIGHT = 48
const DEFAULT_HEAD_HEIGHT = 48
const DEFAULT_TAIL_HEIGHT = 16
const DEFAULT_CONNECTOR_HEIGHT = 48
const DEFAULT_INNER_HEIGHT = 64
const DEFAULT_INTERMEDIATE_HEIGHT = 16
const BLOCK_PADDING_LEFT = 16
const BLOCK_PADDING_RIGHT = 16
const FUNCTION_PARAM_HEIGHT = 36
const MIN_FUNCTION_WIDTH = 160
const MIN_WIDTH = 112
const VALUE_WIDTH = 144
const VARINIT_WIDTH = 208
const LOOP_VARIABLE_WIDTH = 240
const RETURNS_WIDTH = 128
const VAR_DEFAULT_WIDTH = 80
const PADDING_X = 16
const PADDING_Y = 16
const PADDING_X_CONNECTOR = 23
const EXTENSION_CONDITION_LEFT = 96

const PADDING_LR = BLOCK_PADDING_LEFT + BLOCK_PADDING_RIGHT

export class NeoLayouter extends BaseLayouter {
  // todo this class desperately needs refactoring

  measureBlock(block: AnyBlock): SizeProps {
    const size = SizeProps.empty()

    if (block.connectors.inputExtensions.length > 0) {
      if (
        block.connectors.inners.filter(it => it.role == ConnectorRole.Input).length > 0 ||
        block.connectors.byRole(ConnectorRole.Conditional).firstOrNull()
      ) {
        // skip this step
      } else {
        block.connectors.inputExtensions.map((connector, index) => {
          const connected = block.connectedBlocks.byConnector(connector)
          if (connected != null) {
            size.addHeight(
              HeightProp.Head,
              this.blockRegistry.getSize(connected).fullHeight +
                (index + 1 != block.connectors.inputExtensions.length ? PADDING_Y : 0)
            )
          } else {
            size.addHeight(HeightProp.Head, DEFAULT_CONNECTOR_HEIGHT)
          }
        })
      }
    } else if (block.type == BlockType.Expression && (block.data as BlockDataExpression).editable) {
      const customExpression = (block.data as BlockDataExpression).customExpression?.get("kt")
      const lines = customExpression?.split("\n") ?? []
      size.addHeight(HeightProp.Head, Math.max(lines.length * 20, 60))
      size.addWidth(WidthProp.Left, Math.max(200, roundToStuds(codeWidth(lines))))
    } else {
      size.addHeight(HeightProp.Head, DEFAULT_HEAD_HEIGHT)
    }

    /*
     * Function params & name
     */

    if (block.type == BlockType.Function) {
      const data = block.data as BlockDataFunction

      if (data.params.length > 0 || (data.paramsEditable ?? !data.isMain)) {
        data.params.map(() => size.addHeight(HeightProp.Head, FUNCTION_PARAM_HEIGHT))
        if (data.paramsEditable ?? !data.isMain)
          size.addHeight(HeightProp.Head, FUNCTION_PARAM_HEIGHT)
        size.addHeight(HeightProp.Head, PADDING_Y)
      }

      const width = roundToStuds(this.functionHeadWidth(data))
      // the padding is added together with the body
      if (width > PADDING_LR) size.addWidth(WidthProp.Middle, width - PADDING_LR)
    }

    /*
     * Conditional block extension
     */
    if (block.connectors.byRole(ConnectorRole.Conditional).firstOrNull()) {
      const extension = block.conditional
      const extensionWidth = extension
        ? this.getMeasuredWidth(extension) - PADDING_X
        : VAR_DEFAULT_WIDTH
      const height = extension ? this.getMeasuredStackHeight(extension) - 2 * PADDING_Y : MIN_HEIGHT
      const left = EXTENSION_CONDITION_LEFT - (block.type == BlockType.LogicNot ? PADDING_LR : 0)

      size.addWidth(WidthProp.Middle, left - BLOCK_PADDING_LEFT)
      size.addWidth(WidthProp.Right, extensionWidth)
      size.addHeight(HeightProp.Head, height + PADDING_Y)
      size.addZone({
        x: left,
        y: BLOCK_PADDING_RIGHT / 2,
        width: extensionWidth,
        height: height,
      })
    }

    /*
     * Inner connected blocks
     */

    if (block.type == BlockType.ForRange || block.type == BlockType.ForEach) {
      size.addWidth(WidthProp.Middle, LOOP_VARIABLE_WIDTH - PADDING_LR)
    }

    if (block.type == BlockType.Function && block.connectors.outputExtension) {
      // leave space for the "returns" label next to the returned value
      const output = block.output?.let(it => this.getMeasuredWidth(it)) ?? MIN_WIDTH
      const missing = output + RETURNS_WIDTH + PADDING_LR - size.fullWidth - PADDING_LR
      if (missing > 0) size.addWidth(WidthProp.Middle, Math.ceil(missing / 16) * 16)
    }

    const insets = block.connectors.inners.filter(it => it.role != ConnectorRole.Input)
    if (insets.length > 0) {
      size.addWidth(WidthProp.Left, BLOCK_PADDING_LEFT)
      size.addWidth(WidthProp.Right, BLOCK_PADDING_RIGHT)
      insets.map((connector, index) => {
        const connected = block.connectedBlocks.byConnector(connector)
        const height = connected ? this.getMeasuredStackHeight(connected) : DEFAULT_INNER_HEIGHT
        let width = connected == null ? MIN_WIDTH : this.getMeasuredWidth(connected, true)
        if (block.type != BlockType.Function) width += PADDING_X

        size.addZone({
          x: size.leftWidth,
          y: size.fullHeight,
          width: Math.floor(Math.max(width, size.fullWidth - PADDING_LR) / 16) * 16,
          height: Math.floor(height / 16) * 16,
        })
        size.addHeight(HeightProp.Body, height)
        if (size.fullWidth < width + PADDING_LR) {
          size.addWidth(WidthProp.Middle, width - size.fullWidth + PADDING_LR)
        }
        if (index < insets.length - 1) {
          size.addHeight(HeightProp.Intermediate, DEFAULT_INTERMEDIATE_HEIGHT)
        }
      })
    }

    /*
     * VARSET block
     */

    if (block.type == BlockType.VarSet) {
      const connectedInner = block.connectedBlocks.byConnector(block.connectors.inners[0])
      const innerSize = connectedInner ? this.blockRegistry.getSize(connectedInner) : null
      const innerHeight = innerSize?.fullHeight ?? MIN_HEIGHT

      const inputHeight =
        block.connectedBlocks
          .byConnector(block.connectors.inputExtensions[0] ?? null)
          ?.let(connected => this.blockRegistry.getSize(connected).fullHeight) ??
        DEFAULT_CONNECTOR_HEIGHT

      size.addWidth(WidthProp.Left, BLOCK_PADDING_LEFT * 1.5)
      size.addWidth(WidthProp.Middle, innerSize?.fullWidth ?? VAR_DEFAULT_WIDTH)
      size.addWidth(WidthProp.Right, BLOCK_PADDING_RIGHT * 1.5)
      size.addHeight(
        HeightProp.Head,
        BLOCK_PADDING_RIGHT / 2 + Math.max(0, (inputHeight - innerHeight - BLOCK_PADDING_RIGHT) / 2)
      )
      size.addHeight(HeightProp.CutRow, innerHeight)
      size.addHeight(
        HeightProp.Tail,
        BLOCK_PADDING_RIGHT / 2 + Math.max(0, (inputHeight - innerHeight - BLOCK_PADDING_RIGHT) / 2)
      )

      size.addZone({
        x: size.leftWidth,
        y: size.fullHeadHeight,
        width: innerSize?.fullWidth ?? VAR_DEFAULT_WIDTH,
        height: innerHeight,
      })
    }

    /*
     * Sizes per regular block type
     */

    switch (block.type) {
      case BlockType.Value:
        if ((block.data as BlockDataValue<any>).type == DataType.Boolean)
          size.addWidth(WidthProp.Left, MIN_WIDTH)
        else size.addWidth(WidthProp.Left, this.valueWidth(block))
        break
      case BlockType.Variable:
        size.addWidth(
          WidthProp.Left,
          Math.max(48, Math.ceil(((block.data as BlockDataVariable).name.length * 9.9 + 14) / 16) * 16)
        )
        break
      case BlockType.VarInit:
        size.addWidth(WidthProp.Right, this.variableInitWidth(block))
        size.addHeight(HeightProp.Tail, DEFAULT_TAIL_HEIGHT)
        break
      case BlockType.FunctionInvoke: {
        const { name, functionHelper } = block.data as BlockDataFunctionReference
        const params = functionHelper?.deref()?.getParams(name) ?? []
        const longestParam = Math.max(0, ...params.map(it => it.name.length))
        const width = name.length * 9 + (longestParam ? longestParam * 8 + 16 : 0) + 28
        size.addWidth(WidthProp.Left, Math.max(96, Math.ceil(width / 16) * 16))
        break
      }
      case BlockType.Comment:
        size.addWidth(
          WidthProp.Left,
          Math.round(((block.data as BlockDataComment).value.length * 7.9 + 8) / 16) * 16
        )
        break
      case BlockType.LogicNot:
        size.addWidth(WidthProp.Left, BLOCK_PADDING_LEFT)
        size.addWidth(WidthProp.Right, BLOCK_PADDING_RIGHT)
        break
      case BlockType.VarSet:
        break
      case BlockType.Expression: {
        const { expression, editable } = block.data as BlockDataExpression
        if (editable) break
        const longestLabel = Math.max(
          ...DefinedExpressionData[expression].labels.map(it => it.length)
        )
        const width = Math.ceil((longestLabel * 8.8 + 28) / 16) * 16
        size.addWidth(WidthProp.Left, Math.max(expression == "Println" ? 80 : 64, width))
        break
      }
      default:
        if (size.fullWidth < MIN_WIDTH) {
          size.addWidth(WidthProp.Middle, MIN_WIDTH - size.fullWidth)
        }
    }

    const fullHeight = size.fullHeight
    if (block.connectors.outputExtension) {
      const height =
        block.output?.let(it => this.blockRegistry.getSize(it).fullHeight) ?? MIN_HEIGHT
      const width = block.output?.let(it => this.outputWidth(it)) ?? MIN_WIDTH
      size.addZone({
        x: size.fullWidth - width - BLOCK_PADDING_RIGHT,
        y: size.fullHeight + PADDING_Y,
        width: width,
        height: height,
      })
      size.addHeight(HeightProp.Tail, height + 2 * PADDING_Y)
    } else if (insets.length > 0) {
      size.addHeight(HeightProp.Tail, DEFAULT_TAIL_HEIGHT)
    } else if (
      fullHeight < MIN_HEIGHT &&
      block.type != BlockType.Value &&
      block.type != BlockType.Variable
    ) {
      size.addHeight(HeightProp.Tail, Math.min(MIN_HEIGHT - fullHeight, DEFAULT_TAIL_HEIGHT))
    }

    return size
  }

  /** Grows with the text, very long texts are cut off */
  private valueWidth(block: AnyBlock): number {
    const { type, value, placeholder } = block.data as BlockDataValue<DataType>
    if (type == DataType.Dynamic && !block.isInDrawer)
      return Math.max(VALUE_WIDTH, roundToStuds(codeWidth([String(value ?? "")])))
    if (type != DataType.String) return VALUE_WIDTH
    const text = (!block.isInDrawer && String(value ?? "")) || placeholder || ""
    return Math.max(VALUE_WIDTH, roundToStuds(fieldWidth(text.slice(0, 32)) + 16))
  }

  /** Width needed by the name and parameters of a function */
  private functionHeadWidth({ name, isMain, nameEditable, params, paramsEditable }: BlockDataFunction) {
    const isNameFixed = isMain || nameEditable === false
    const shownName = name.slice(0, 30)
    const widths = [40 + (isNameFixed ? textWidth(shownName) : fieldWidth(shownName))]
    if (paramsEditable ?? !isMain) {
      widths.push(MIN_FUNCTION_WIDTH)
      // name, type and the button to remove it
      const names = Math.max(...params.map(it => fieldWidth(it.name.slice(0, 24) || "param")))
      const types = Math.max(...params.map(it => typeFieldWidth(it.type)))
      if (params.length > 0) widths.push(names + types + 52)
    } else {
      widths.push(...params.map(it => 40 + textWidth(`${it.name}: ${DataTypeNames[it.type]}`)))
    }
    return Math.max(...widths)
  }

  /** Leaves enough space to show the whole name */
  private variableInitWidth(block: AnyBlock): number {
    const { name, type } = block.data as BlockDataVariableInit<DataType>
    const nameWidth = fieldWidth(block.isInDrawer ? "name" : name.slice(0, 24) || "name")
    const fields = type == DataType.Dynamic ? nameWidth + 56 : nameWidth + typeFieldWidth(type) + 52
    return Math.max(VARINIT_WIDTH, roundToStuds(fields))
  }

  /** Width of a returned value including everything connected to it, so nothing sticks out of the function */
  private outputWidth(output: AnyBlock): number {
    const hasInputs = output.inputs.some(it => it != null)
    return hasInputs
      ? this.getMeasuredWidth(output, false) - PADDING_X
      : this.blockRegistry.getSize(output).fullWidth
  }

  protected calculateBlockPosition(
    block: AnyBlock,
    _size: SizeProps,
    registeredParent: AnyRegisteredBlock,
    parentConnector: Connector
  ): Coordinates {
    if (parentConnector.role == ConnectorRole.Conditional) {
      return new Coordinates(
        parentConnector.globalPosition.x - BLOCK_DEPTH,
        registeredParent.globalPosition.y + BLOCK_PADDING_RIGHT / 2 - BLOCK_DEPTH
      )
    }
    if (
      parentConnector.type == ConnectorType.Inner &&
      parentConnector.role == ConnectorRole.Input
    ) {
      return new Coordinates(
        parentConnector.globalPosition.x,
        registeredParent.globalPosition.y + registeredParent.size.fullHeadHeight - BLOCK_DEPTH
      )
    }
    if (
      parentConnector.type == ConnectorType.Extension &&
      parentConnector.role == ConnectorRole.Input
    ) {
      const inputIndex = registeredParent.block.connectors.inputExtensions.indexOf(parentConnector)
      return new Coordinates(
        parentConnector.globalPosition.x + PADDING_X,
        registeredParent.globalPosition.y +
          registeredParent.size!.heads.slice(0, inputIndex).reduce((acc, h) => acc + h, 0)
      )
    }
    if (parentConnector.role == ConnectorRole.Output) {
      return new Coordinates(
        registeredParent.globalPosition.x +
          registeredParent.size.fullWidth -
          this.outputWidth(block) -
          BLOCK_PADDING_RIGHT -
          BLOCK_DEPTH,
        registeredParent.globalPosition.y +
          registeredParent.size!.tails.reduce(
            (acc, cur) => acc - cur,
            registeredParent.size!.fullHeight
          ) +
          PADDING_Y -
          BLOCK_DEPTH
      )
    }

    if (parentConnector.type == ConnectorType.Inner) {
      const inFun = parentConnector.parentBlock?.type == BlockType.Function
      return parentConnector.globalPosition.add(
        new Coordinates(inFun ? -PADDING_X_CONNECTOR : 0, inFun ? PADDING_Y : PADDING_Y)
      )
    }

    return parentConnector.globalPosition.add(new Coordinates(-PADDING_X_CONNECTOR, PADDING_Y))
  }

  protected override getMeasuredStackHeight(block: AnyBlock): number {
    let height = this.blockRegistry.getSize(block).fullHeight + PADDING_Y
    let after = block.after
    while (after != null) {
      height += this.blockRegistry.getSize(after).fullHeight + PADDING_Y
      after = after.after
    }
    return height + PADDING_Y
  }

  protected getMeasuredWidth(block: AnyBlock, includingPlaceholders: boolean = true): number {
    const width = this.blockRegistry.getSize(block).fullWidth + PADDING_X
    let inputs = block.inputs
    let maxInputWidth = 0
    for (const input of inputs) {
      const inputWidth =
        input !== null
          ? this.getMeasuredWidth(input, includingPlaceholders)
          : includingPlaceholders
            ? MIN_WIDTH
            : 0
      if (inputWidth > maxInputWidth) maxInputWidth = inputWidth
    }
    const downstreamWidth = block.downstreamWithConnectors.reduce(
      (acc, { block: connectedBlock }) => {
        const connectedSize = this.getMeasuredWidth(connectedBlock, includingPlaceholders)
        return Math.max(acc, connectedSize)
      },
      0
    )
    return Math.max(width + maxInputWidth, downstreamWidth)
  }

  protected calculateConnectorOffset(
    connector: Connector,
    block: AnyBlock,
    _blockPosition: Coordinates,
    blockSize: SizeProps
  ): Coordinates {
    switch (connector.type) {
      case ConnectorType.Before:
        if (connector.role == ConnectorRole.Input)
          return new Coordinates(0, DEFAULT_CONNECTOR_HEIGHT / 2)
        else return new Coordinates(PADDING_X_CONNECTOR, 0)

      case ConnectorType.After:
        return new Coordinates(PADDING_X_CONNECTOR, blockSize.fullHeight)

      case ConnectorType.Inner: {
        if (connector.role == ConnectorRole.Input) {
          // only one inner input is currently supported
          return new Coordinates(
            blockSize.leftWidth - BLOCK_DEPTH,
            blockSize.fullHeadHeight + DEFAULT_CONNECTOR_HEIGHT / 2 - BLOCK_DEPTH
          )
        }

        const index = block.connectors.inners.indexOf(connector)
        let bodiesCount = 0
        const yOffset = blockSize.bodiesAndIntermediates.reduce((acc, sizing) => {
          if (bodiesCount == index) {
            if (sizing.prop == HeightProp.Intermediate) acc += DEFAULT_INTERMEDIATE_HEIGHT
            bodiesCount++
          }
          if (bodiesCount > index) return acc
          if (sizing.prop == HeightProp.Body) bodiesCount++
          return acc + sizing.value
        }, 0)

        return new Coordinates(
          blockSize.leftWidth + PADDING_X_CONNECTOR - BLOCK_DEPTH,
          blockSize.fullHeadHeight + yOffset - BLOCK_DEPTH
        )
      }

      case ConnectorType.Extension: {
        if (connector.role == ConnectorRole.Output) {
          // we can expect blocks to have a maximum of one output connector
          return new Coordinates(
            blockSize.fullWidth - BLOCK_PADDING_RIGHT - MIN_WIDTH / 2,
            blockSize.tails.reduce((acc, cur) => acc - cur, blockSize.fullHeight) +
              DEFAULT_CONNECTOR_HEIGHT / 2 +
              PADDING_Y
          )
        }

        if (connector.role == ConnectorRole.Conditional) {
          const left =
            EXTENSION_CONDITION_LEFT - (block.type == BlockType.LogicNot ? PADDING_LR : 0)
          return new Coordinates(left, PADDING_Y + BLOCK_PADDING_RIGHT / 2)
        }

        const index = block.connectors.inputExtensions.indexOf(connector)

        const previousHeights = block.connectors.inputExtensions
          .slice(0, index)
          .reduce((acc, connector) => {
            const connected = block.connectedBlocks.byConnector(connector)
            if (connected != null) {
              return acc + this.blockRegistry.getSize(connected).fullHeight + PADDING_Y
            } else {
              return acc + DEFAULT_CONNECTOR_HEIGHT
            }
          }, 0)

        return new Coordinates(blockSize.fullWidth, previousHeights + DEFAULT_CONNECTOR_HEIGHT / 2)
      }

      case ConnectorType.Internal:
        return new Coordinates(0, 0)

      default:
        return Coordinates.zero
    }
  }
}
