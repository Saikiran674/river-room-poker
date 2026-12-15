import { check, random, finish, next } from './core.mjs'
export const safe = [0, 8, 13, 21, 26, 34, 39, 47]
export function square(r, i, n) {
  return (r.colors[i] * 13 + n) % 52
}
export function ludoStart(r) {
  r.colors = r.names.length === 2 ? [0, 2] : r.names.map((_, i) => i)
  r.pawns = r.names.map(() => [-1, -1, -1, -1])
  r.sixes = 0
  r.die = 0
}
export function ludo(r, i, a) {
  check(i === r.turn)
  const pieces = r.pawns[i],
    name = r.names[i]
  if (a.op === 'roll') {
    check(!r.die)
    const d = (r.die = random(6) + 1)
    r.last = d
    r.sixes = d === 6 ? r.sixes + 1 : 0
    r.legal = pieces.flatMap((v, k) =>
      (v < 0 ? d === 6 : v + d <= 56) ? [k] : [],
    )
    if (r.sixes === 3 || !r.legal.length) {
      r.message =
        name +
        (r.sixes === 3
          ? ' rolled three sixes. Turn lost.'
          : ' rolled ' + d + ' with no move.')
      r.turn = next(r, i)
      r.sixes = r.die = 0
      r.legal = []
    } else r.message = name + ' rolled ' + d + '. Choose a pawn.'
    return
  }
  check(a.op === 'move' && r.die && r.legal.includes(a.value))
  const k = a.value,
    v = (pieces[k] = pieces[k] === -1 ? 0 : pieces[k] + r.die)
  const spot = square(r, i, v)
  let captures = 0
  if (v < 51 && !safe.includes(spot))
    r.pawns.forEach((other, j) => {
      if (j !== i)
        other.forEach((p, n) => {
          if (p >= 0 && p < 51 && square(r, j, p) === spot) {
            other[n] = -1
            captures++
          }
        })
    })
  r.message =
    name +
    (captures
      ? ' sent ' + captures + ' back to base!'
      : v === 56
        ? ' brought a pawn home!'
        : ' moved pawn ' + (k + 1) + '.')
  if (pieces.every((v) => v === 56))
    return finish(r, [i], 'All four pawns home!')
  if (!captures && v !== 56 && r.die !== 6) r.turn = next(r, i)
  r.legal = []
  r.die = 0
}
