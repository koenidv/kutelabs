import { DataTypeNames, type DataType } from "../../blocks/configuration/DataType"

/** Width of a character within input fields (monospace, 15px) */
const FIELD_CHARACTER_WIDTH = 9.3
/** Width of a character in text that is directly on a block (monospace, 16px) */
const TEXT_CHARACTER_WIDTH = 9.9

export const textWidth = (text: string) => text.length * TEXT_CHARACTER_WIDTH

/** Width of an input field that shows the whole text, including its border and padding */
export const fieldWidth = (text: string) => Math.ceil(text.length * FIELD_CHARACTER_WIDTH + 18)

/** Width of a selector that shows the whole type name next to its arrow */
export const typeFieldWidth = (type: DataType) => fieldWidth(DataTypeNames[type]) + 10

/** Width of a code field, very long lines have to be scrolled */
export const codeWidth = (lines: string[]) =>
  Math.min(44, Math.max(0, ...lines.map(it => it.replace(/\t/g, "  ").length))) * 8.7 + 28

export const roundToStuds = (width: number) => Math.ceil(width / 16) * 16
