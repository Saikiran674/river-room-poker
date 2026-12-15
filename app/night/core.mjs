export function check(ok, msg = 'That move is unavailable.') {
  if (!ok) throw Error(msg)
}
export function random(n) {
  const max = 4294967296 - (4294967296 % n)
  let x
  do {
    x = crypto.getRandomValues(new Uint32Array(1))[0]
  } while (x >= max)
  return x % n
}
export function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}
export const ranks = '23456789TJQKA'
export const deck = () =>
  [...'shdc'].flatMap((s) => [...ranks].map((v) => v + s))
export function finish(r, winners, text) {
  r.done = true
  r.winners = winners
  r.message = text
  r.turn = -1
  r.deadline = null
}
export function next(r, i, excluded = []) {
  for (let n = 1; n <= r.names.length; n++) {
    const j = (i + n) % r.names.length
    if (!excluded.includes(j)) return j
  }
  return -1
}
