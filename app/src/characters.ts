const files = import.meta.glob<string>("./assets/characters/*.svg", {
  eager: true,
  query: "?url",
  import: "default",
})

const urls = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split("/").pop()!.replace(".svg", ""), url])
)

const descriptions: Record<string, string> = {
  wave: "smiles and waves hello",
  blocks: "puts a yellow block on top of a stack of colored blocks",
  print: "holds up a speech bubble that says Hi!",
  order: "points at step 3 on a numbered list",
  bug: "looks at a friendly pink bug through a magnifying glass",
  box: "puts a card with the number 7 into a box labelled score",
  counter: "holds an abacus with colored beads",
  mailbox: "posts a letter into a yellow and purple mailbox",
  types: "holds a triangle and a circle above a box with matching holes",
  quiz: "thinks, next to two question marks",
  tape: "holds two cards that are joined with a strip of tape",
  crossroads: "shrugs beside a signpost with arrows pointing left and right",
  scale: "compares a box and a star on two scales",
  umbrella: "stands in the rain under a yellow and purple umbrella",
  loop: "runs inside a big yellow wheel",
  list: "reads a long shopping list that curls along the floor",
  rocket: "looks out of the window of a rocket",
  stop: "holds up a red stop sign",
  toolbox: "carries a yellow toolbox",
  machine: "pulls the lever of a machine that turns a ball into a star",
  melting: "watches a yellow block melt into code",
  laptop: "sits behind a laptop",
  postcard: "holds a postcard with a heart and a stamp",
  celebrate: "cheers with both arms up under falling confetti",
  sleepy: "sleeps standing up, hugging a pillow",
  empty: "peeks over an edge",
}

/** Drawing of Boozle, or null if there is none with this name */
export function getCharacter(name: string | undefined): { src: string; alt: string } | null {
  if (!name || !urls[name]) return null
  return { src: urls[name], alt: `Boozle ${descriptions[name] ?? ""}`.trim() }
}
