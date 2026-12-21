import { tambolaPrizes, prizeAmounts, winsTicket } from './tambola.mjs'
import { Chess } from 'chess.js'
import { check, finish, random, shuffle, next } from './core.mjs'
import { snowStep, snowLength, snowTicks, rider } from './snow.mjs'
import { step, lengthM, driver } from './drive.mjs'
import { links, throwBall, scorecard, bowlDuration } from './sports.mjs'
const list = (n) => Array.from({ length: n }, (_, i) => i)
function ticket() {
  const cols = list(9).map(() => [])
  for (const j of shuffle(list(9))) {
    const row = shuffle([0, 1, 2]).sort(
      (a, b) =>
        cols.flat().filter((v) => v === a).length -
        cols.flat().filter((v) => v === b).length,
    )[0]
    cols[j].push(row)
  }
  for (const row of [0, 1, 2])
    for (const j of shuffle(
      list(9).filter((i) => !cols[i].includes(row)),
    ).slice(0, 2))
      cols[j].push(row)
  return cols
    .map((rows, j) => {
      const nums = shuffle(
        list(j === 0 ? 9 : j === 8 ? 11 : 10).map((i) => i + (j ? j * 10 : 1)),
      )
        .slice(0, rows.length)
        .sort((a, b) => a - b)
      rows.sort()
      return [0, 1, 2].map((i) => nums[rows.indexOf(i)] || 0)
    })
    .flatMap((col, j) => col.map((n, i) => [j + 9 * i, n]))
    .sort((a, b) => a[0] - b[0])
    .map((v) => v[1])
}
export function begin(r) {
  const each = (fn) => r.names.map(fn)
  switch (r.kind) {
    case 'chess':
      Object.assign(r, {
        white: r.turn,
        fen: new Chess().fen(),
        moves: [],
        positions: [],
        message: 'White to move',
      })
      break
    case 'snakes':
      Object.assign(r, {
        spots: each(() => 0),
        message: 'Roll to enter the board',
      })
      break
    case 'bowling':
      Object.assign(r, {
        pins: list(10),
        frames: each(() => [[]]),
        scores: each(() => 0),
        message: 'Find the pocket',
      })
      break
    case 'snow':
      Object.assign(r, {
        turn: -1,
        seed: random(100000),
        cars: each(rider),
        go: Date.now() + 4500,
        deadline: Date.now() + 124500,
      })
      break
    case 'racing':
      Object.assign(r, {
        turn: -1,
        seed: random(100000),
        cars: each(driver),
        go: Date.now() + 4500,
        deadline: Date.now() + 94500,
      })
      break
    case 'tambola':
      Object.assign(r, {
        turn: -1,
        stock: shuffle(list(90).map((i) => i + 1)),
        ticketSets: each((_, i) => list(r.ticketCounts?.[i] || 1).map(ticket)),
        payouts: each(() => 0),
        prizeAmounts: prizeAmounts(r.pot || 0),
        prizePayouts: {},
        called: [],
        prizes: {},
        deadline: Date.now() + (r.callSeconds || 15) * 1000,
      })
      r.hands = r.ticketSets.map((set) => set[0])
      break
  }
}
function chess(r, i, v) {
  const game = new Chess(r.fen)
  check(
    v &&
      typeof v.from === 'string' &&
      typeof v.to === 'string' &&
      ['q', 'r', 'b', 'n'].includes(v.promotion),
  )
  let m
  try {
    m = game.move({ from: v.from, to: v.to, promotion: v.promotion })
  } catch {
    check(false, 'Illegal move')
  }
  const key = (fen) => fen.split(' ').slice(0, 4).join(' ')
  if (m.isCapture() || m.piece === 'p') r.positions = []
  else r.positions.push(key(r.fen))
  r.fen = game.fen()
  r.moves.push(m.san)
  r.last = [m.from, m.to]
  r.turn = 1 - i
  r.message = m.san + (game.inCheck() ? ' · Check' : '')
  if (game.isCheckmate()) finish(r, [i], 'Checkmate')
  else if (
    game.isDraw() ||
    r.positions.filter((p) => p === key(r.fen)).length >= 2
  )
    finish(r, [], game.isStalemate() ? 'Stalemate' : 'Draw')
}
function roll(r, i) {
  const die = random(6) + 1,
    from = r.spots[i],
    to = from + die
  const end = to > 100 ? from : links[to] || to
  r.spots[i] = end
  r.roll = { die, from, to, end, i, no: (r.roll?.no || 0) + 1 }
  r.message =
    r.names[i] +
    ' rolled ' +
    die +
    (to > 100
      ? ' · Overshot'
      : to === end
        ? ''
        : end > to
          ? ' · Ladder!'
          : ' · Snake!')
  if (end === 100) finish(r, [i], 'Reached 100!')
  else if (die !== 6) r.turn = next(r, i)
  r.readyAt = Date.now() + 1100
}
function bowl(r, i, v) {
  check(
    v &&
      [v.x, v.aim, v.hook].every(
        (n) => Number.isFinite(n) && Math.abs(n) <= 1,
      ) &&
      Number.isInteger(v.power) &&
      v.power >= 20 &&
      v.power <= 100,
  )
  const hit = throwBall(r.pins, v),
    left = r.pins.filter((n) => !hit.includes(n)),
    frames = r.frames[i],
    f = frames.at(-1)
  r.throw = { ...v, pins: r.pins, hit, i, no: (r.throw?.no || 0) + 1 }
  f.push(hit.length)
  const strike = hit.length === 10,
    spare = !strike && !left.length
  r.message =
    r.names[i] +
    ' · ' +
    (strike ? 'Strike!' : spare ? 'Spare!' : hit.length + ' pins')
  r.scores[i] = scorecard(frames)
  const final = frames.length === 10
  const over = final
    ? f.length === 3 || (f.length === 2 && f[0] + f[1] < 10)
    : f.length === 2 || strike
  r.pins = over || !left.length ? list(10) : left
  r.readyAt = Date.now() + bowlDuration
  if (over) {
    if (final && next(r, i) === r.firstBowler) {
      const high = Math.max(...r.scores)
      finish(
        r,
        list(r.names.length).filter((j) => r.scores[j] === high),
        'Final score · ' + high,
      )
    } else {
      if (!final) frames.push([])
      r.turn = next(r, i)
    }
  }
}
function raceEnd(r) {
  const end = r.kind === 'snow' ? snowLength : lengthM
  const finishers = r.cars.filter((c) => c.d >= end)
  const t = Math.min(...finishers.map((c) => c.t))
  finish(
    r,
    list(r.names.length).filter((i) => r.cars[i].d >= end && r.cars[i].t === t),
    finishers.length
      ? 'Fastest time · ' + (t / 20).toFixed(2) + 's'
      : 'Time up · No finishers',
  )
}
export function arcade(r, i, { op, value: v }) {
  if (['racing', 'snow'].includes(r.kind)) {
    const c = r.cars[i],
      snow = r.kind === 'snow',
      end = snow ? snowLength : lengthM
    check(
      op === 'drive' &&
        v &&
        typeof v.keys === 'string' &&
        (snow
          ? /^[0-9a-v]{1,2400}$/.test(v.keys) &&
            [...v.keys].every((k) => (parseInt(k, 36) & 3) < 3)
          : /^[012456]{1,1800}$/.test(v.keys)) &&
        Number.isInteger(v.at) &&
        v.at >= 0 &&
        v.at + v.keys.length <= (snow ? snowTicks : 1800) &&
        v.at <= c.t &&
        v.at + v.keys.length <= Math.floor((Date.now() - r.go) / 50) + 2,
    )
    for (const k of v.keys.slice(c.t - v.at))
      (snow ? snowStep : step)(c, snow ? parseInt(k, 36) : +k, r.seed)
    if (r.cars.every((x) => x.d >= end)) raceEnd(r)
    return
  }
  check(i === r.turn && !(r.readyAt > Date.now()), 'Wait for your turn.')
  if (r.kind === 'chess' && op === 'move') chess(r, i, v)
  else if (r.kind === 'snakes' && op === 'roll') roll(r, i)
  else if (r.kind === 'bowling' && op === 'bowl') {
    r.firstBowler ??= i
    bowl(r, i, v)
  } else check(false)
}
export function arcadeTick(r) {
  if (['racing', 'snow'].includes(r.kind)) {
    raceEnd(r)
    return
  }
  const n = r.stock.pop()
  r.calledAt = Date.now()
  r.called.push(n)
  r.message = 'Number ' + n
  for (const [label] of tambolaPrizes) {
    if (r.prizes[label]) continue
    const tickets = r.ticketSets || r.hands.map((h) => [h])
    const winners = tickets.flatMap((set, i) =>
      set.some((h) => winsTicket(h, r.called, label)) ? [i] : [],
    )
    if (winners.length) {
      r.prizes[label] = winners
      if (r.pot) {
        const amount = r.prizeAmounts[label]
        r.prizePayouts[label] = winners.map((i, j) => ({
          i,
          amount:
            Math.floor(amount / winners.length) +
            (j < amount % winners.length ? 1 : 0),
        }))
        for (const pay of r.prizePayouts[label]) r.payouts[pay.i] += pay.amount
      }
    }
  }
  if (r.prizes['Full house'])
    finish(r, r.prizes['Full house'], 'Full house · ' + n)
  else r.deadline = Date.now() + (r.callSeconds || 15) * 1000
}
