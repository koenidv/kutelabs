/**
 * Checks that a solution only uses blocks the learner can get: the ones in the workspace
 * from the start, and the ones in the drawer. Mirrors how the editor matches drawer blocks
 * (blocksMatch.ts) and which blocks it creates by itself (variables, function calls).
 */

type Block = { type: string; data?: any; elsebranch?: boolean; connectedBlocks?: any[]; count?: number }

export function flatten(block: Block): Block[] {
  return [
    block,
    ...(block.connectedBlocks ?? []).filter(it => it && it.type).flatMap(it => flatten(it)),
  ]
}

const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

type Candidate = { block: Block; left: number; source: "workspace" | "drawer" }

function satisfies(cand: Block, need: Block): boolean {
  if (cand.type !== need.type) return false
  const c = cand.data ?? {}
  const n = need.data ?? {}
  switch (need.type) {
    case "value":
      if (c.type !== n.type) return false
      return c.editable === false ? equal(c.value, n.value) : true
    case "expression":
      if (c.expression !== n.expression) return false
      if (n.expression === "Custom" && !c.editable)
        return equal(c.customExpression, n.customExpression)
      return true
    case "math_operation":
      return c.editable === false ? c.operator === n.operator : true
    case "logic_comparison":
    case "logic_junction":
      return c.editable === false ? c.mode === n.mode : true
    case "variable_set":
      // the mode can't be changed in the editor
      return (c.mode ?? "=") === (n.mode ?? "=")
    case "variable_init":
      if (c.nameEditable === false && c.name !== n.name) return false
      if (c.typeEditable === false && c.type !== n.type) return false
      return (c.mutable ?? true) === (n.mutable ?? true)
    case "for_range":
    case "for_each":
      return c.nameEditable === false ? c.name === n.name : true
    case "conditional":
      return Boolean(cand.elsebranch) === Boolean(need.elsebranch)
    case "function":
      if (c.name !== n.name && c.nameEditable === false) return false
      if (!equal(c.params ?? [], n.params ?? []) && c.paramsEditable === false) return false
      return true
    default:
      return true
  }
}

const describeBlock = (it: Block) =>
  `${it.type}${it.data?.expression ? ` ${it.data.expression}` : it.data?.mode ? ` ${it.data.mode}` : it.data?.operator ? ` ${it.data.operator}` : it.data?.name ? ` ${it.data.name}` : it.data?.type ? ` ${it.data.type}` : ""}`

/** @returns descriptions of the blocks the learner has no way to get */
export function missingBlocks(
  initial: { block: Block }[],
  drawer: Block[] | undefined,
  solution: { block: Block }[]
): string[] {
  const candidates: Candidate[] = [
    ...initial.flatMap(it => flatten(it.block)).map(block => ({ block, left: 1, source: "workspace" as const })),
    ...(drawer ?? []).map(block => ({
      block,
      left: (block.count ?? -1) < 0 ? Infinity : block.count!,
      source: "drawer" as const,
    })),
  ]
  const needed = solution.flatMap(it => flatten(it.block))

  // blocks that are created automatically
  const declared = new Set<string>()
  const functions = new Set<string>()
  for (const it of needed) {
    if (["variable_init", "for_range", "for_each"].includes(it.type)) declared.add(it.data?.name)
    if (it.type === "function") {
      functions.add(it.data?.name)
      ;(it.data?.params ?? []).forEach((p: any) => declared.add(p.name))
    }
  }
  for (const it of candidates.flatMap(c => flatten(c.block))) {
    if (it.type === "function") (it.data?.params ?? []).forEach((p: any) => declared.add(p.name))
  }

  const missing: string[] = []
  for (const need of needed) {
    if (need.type === "comment") continue
    if (need.type === "variable") {
      if (!declared.has(need.data?.name)) missing.push(`variable ${need.data?.name} is never created`)
      continue
    }
    if (need.type === "function_invoke") {
      if (!functions.has(need.data?.name)) missing.push(`call of ${need.data?.name}, which does not exist`)
      continue
    }
    const pool = [
      ...candidates.filter(it => it.source === "workspace"),
      ...candidates.filter(it => it.source === "drawer"),
    ]
    const found = pool.find(it => it.left > 0 && satisfies(it.block, need))
    if (!found) missing.push(describeBlock(need))
    else found.left--
  }
  return missing
}

/** Text values the learner has to type: in the solution but not in the starting blocks */
export function typedTexts(initial: { block: Block }[], solution: { block: Block }[]): string[] {
  const available = initial
    .flatMap(it => flatten(it.block))
    .flatMap(it => textsOf(it))
  const typed: string[] = []
  for (const it of solution.flatMap(s => flatten(s.block)).flatMap(b => textsOf(b))) {
    const index = available.indexOf(it)
    if (index >= 0) available.splice(index, 1)
    else typed.push(it)
  }
  return typed
}

function textsOf(block: Block): string[] {
  const d = block.data ?? {}
  if (block.type === "value" && d.type === "string" && d.value) return [d.value]
  if (block.type === "value" && d.type === "dynamic" && d.value) return [d.value]
  if (block.type === "value" && d.type === "array<string>") return d.value ?? []
  if (block.type === "expression" && d.expression === "Custom" && d.customExpression?.kt)
    return [d.customExpression.kt]
  return []
}
