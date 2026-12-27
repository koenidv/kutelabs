/** Functions available to compiled JavaScript, to make it behave like Kotlin and explain errors in simple words */
export const JS_RUNTIME = `const kute = {
  text: it => Array.isArray(it) ? "[" + it.map(kute.text).join(", ") + "]" : String(it),
  divide: (a, b) => { if (b === 0) throw new Error("You can't divide by zero"); return Math.trunc(a / b) },
  remainder: (a, b) => { if (b === 0) throw new Error("You can't divide by zero"); return a % b },
  toInt: it => {
    if (typeof it === "string" && !/^[+-]?\\d+$/.test(it)) throw new Error('"' + it + '" is not a whole number');
    return Math.trunc(Number(it));
  },
  toDouble: it => {
    if (typeof it === "string" && (it.trim() === "" || isNaN(Number(it)))) throw new Error('"' + it + '" is not a number');
    return Number(it);
  },
  random: (from, to) => {
    if (from > to) throw new Error("There is no number from " + from + " to " + to);
    return from + Math.floor(Math.random() * (to - from + 1));
  },
  check: (list, index) => {
    if (index < 0 || index >= list.length) throw new Error("There is no item " + index + ", the list has " + list.length + " and counting starts at 0");
  },
  get: (list, index) => { kute.check(list, index); return list[index] },
  set: (list, index, value) => { kute.check(list, index); list[index] = value },
  removeAt: (list, index) => { kute.check(list, index); list.splice(index, 1) },
  each: function* (list) {
    const size = list.length;
    for (let i = 0; i < size; i++) {
      yield list[i];
      if (list.length !== size) throw new Error("You can't add or remove items while going through the list");
    }
  },
};`
