const STEPS = 8

/**
 * The black sides of a raised button with chamfered corners, as the value of a `box-shadow`.
 * `--side` is how far it sticks out.
 */
export const chamfer = Array.from({ length: STEPS }, (_, index) => {
  const offset = `calc(var(--side) * ${index + 1} / ${STEPS})`
  return `${offset} ${offset} 0 black`
}).join(", ")
