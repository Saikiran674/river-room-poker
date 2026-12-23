// Practice opponents act through the normal game rules, one move per poll.
import { move, limits, score, ranks } from './game.mjs'
import { catalog } from './night/catalog.mjs'
import { random } from './night/core.mjs'
import { safe, square } from './night/board.mjs'
import { total, choices, value } from './night/blackjack.mjs'
import { declare } from './night/cards.mjs'
import { snowStep, snowLength, snowTicks, snowBot } from './night/snow.mjs'
import { surfBot } from './night/surf.mjs'
import { businessBot } from './night/business.mjs'
import { lfgBot } from './night/lfg.mjs'
import { gate, step, lengthM } from './night/drive.mjs'
import { group, cleared, pockets, free, R } from './night/pool.mjs'
import { Chess } from 'chess.js'
import { clues, partyMove } from './practice-party.mjs'

export function seatBots(g) {
  const names = ['Chintu', 'Bunty', 'Chutki', 'Golu']
  const wanted = Math.max(1, catalog[g.mode][2] - 1)
  for (const p of g.ps)
    if (p.bot && Number(p.id.split(':')[1]) >= wanted) p.left = true
  for (let j = 0; j < Math.max(1, catalog[g.mode][2] - 1); j++) {
    if (g.ps.some((p) => p.id === 'bot:' + j && !p.left)) continue
    const name =
      names[j] +
      (g.ps[0].name.toLowerCase() === names[j].toLowerCase() ? ' ☕' : '')
    move(g, 'bot:' + j, {
      type: 'join',
      name,
      gender: 'Male',
      face: ['🤖', '🐼', '🦊', '🐯'][j],
    })
    Object.assign(
      g.ps.find((p) => p.id === 'bot:' + j),
      { bot: true, ping: 0 },
    )
  }
}
export function prepareSolo(g, a) {
  if (g.lastPlay?.hand !== g.hand) delete g.lastPlay
  const r = g.round
  const pokerTurn = g.ps[g.turn]?.bot
  const timedTurn =
    r &&
    !r.done &&
    r.players[r.turn]?.startsWith('bot:') &&
    !['draw', 'act', 'racing', 'snow', 'surf', 'lfg', 'tambola'].includes(r.kind) &&
    !(r.kind === 'cricket' && r.phase === 'bat') &&
    !(r.kind === 'lie' && r.options)
  // Store one deadline per decision. Polls, chat and reconnects don't reroll it.
  if (g.paused || (!pokerTurn && !timedTurn)) delete g.think
  else if (g.think?.seq !== g.seq) {
    const now = Date.now()
    const start = pokerTurn
      ? now
      : Math.max(now, r.readyAt || 0, r.shot ? r.shot.at + r.shot.duration : 0)
    const delay = pokerTurn
      ? 2900 +
        random(1801) +
        (a.type === 'deal' ? 1800 : 0) +
        (g.price > g.ps[g.turn].bet ? 650 : 0)
      : r.kind === 'business'
        ? (r.phase === 'roll' ? 700 : 350) + random(400)
      : r.kind === 'rummy' && r.drawn
        ? 1450 + random(901)
        : 1950 + random(1401)
    g.think = { seq: g.seq, until: start + delay }
  }
  if (g.award && g.turn < 0) for (const p of g.ps) if (p.bot) p.ready = true
  if (
    a.type === 'night' &&
    a.op === 'start' &&
    g.round &&
    !g.round.practiceClue
  )
    clues(g.round)
}
function poker(g, p) {
  const difficulty = g.difficulty || 'Medium'
  if (difficulty === 'Easy')
    return { type: g.price > p.bet && Math.random() < 0.12 ? 'fold' : 'call' }
  const [a, b] = p.cards.map((c) => ranks.indexOf(c[0]))
  const strength = g.board.length
    ? Math.floor(score([...p.cards, ...g.board]) / 16 ** 5)
    : a === b
      ? 2
      : a + b >= 17
        ? 1
        : 0
  const due = g.price - p.bet,
    { raise, min, max } = limits(g, p)
  const risk = due / (g.ps.reduce((s, q) => s + q.total, 0) + due)
  if (
    due > g.blind &&
    strength < 2 &&
    random(100) < risk * (difficulty === 'Hard' ? 180 : 150) - strength * 28
  )
    return { type: 'fold' }
  if (
    raise &&
    random(100) < 8 + Math.min(38, strength * 12) &&
    (min <= p.stack / 3 || strength >= 3)
  )
    return { type: 'raise', n: Math.min(max, min + random(3) * g.blind) }
  return { type: 'call' }
}
function rummy(r, i, difficulty) {
  const hand = r.hands[i]
  function fit(c) {
    if (c === 'X' || c[0] === r.wild) return 100
    return hand.reduce((n, k) => {
      if (k === 'X' || c === k) return n
      const d = Math.abs(ranks.indexOf(c[0]) - ranks.indexOf(k[0]))
      return (
        n +
        (d === 0
          ? 3
          : c[1] !== k[1]
            ? 0
            : d === 1 || d === 12
              ? 4
              : d === 2
                ? 2
                : 0)
      )
    }, 0)
  }
  if (!r.drawn)
    return {
      op:
        r.pile.length &&
        (fit(r.pile.at(-1)) >= 6 || (!r.stock.length && r.pile.length === 1))
          ? 'open'
          : 'stock',
    }
  const order = hand
    .map((c, j) => ({ j, v: fit(c) + Math.random() }))
    .filter((x) => hand[x.j] !== r.pickup)
    .sort((a, b) => a.v - b.v)
  const value =
    difficulty === 'Easy' ? order[random(order.length)].j : order[0].j
  return {
    op: declare(
      hand.filter((_, j) => j !== value),
      r.wild,
    )
      ? 'declare'
      : 'discard',
    value,
  }
}
function chess(r, difficulty) {
  const board = new Chess(r.fen),
    cost = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
  const options = board
    .moves({ verbose: true })
    .filter((m) => !m.promotion || m.promotion === 'q')
  if (difficulty === 'Easy')
    return { op: 'move', value: options[random(options.length)] }
  const ranked = options.map((m) => {
    board.move(m)
    const danger = Math.max(
      0,
      ...board.moves({ verbose: true }).map((x) => cost[x.captured] || 0),
    )
    board.undo()
    const rating =
      (cost[m.captured] || 0) -
      danger +
      (m.promotion ? 8 : 0) +
      (m.san.includes('#') ? 100 : m.san.includes('+') ? 0.6 : 0) +
      (/[c-f][3-6]/.test(m.to) ? 0.3 : 0) +
      Math.random() * (difficulty === 'Hard' ? 0.12 : 1)
    return { rating, from: m.from, to: m.to, promotion: 'q' }
  })
  return { op: 'move', value: ranked.sort((a, b) => b.rating - a.rating)[0] }
}
function shoot(r, i, difficulty) {
  if (r.shot && Date.now() < r.shot.at + r.shot.duration + 450) return
  let cue = r.balls[0]
  if (r.hand) {
    for (let x = 180; x < 850; x += 45)
      for (let y = 45; y < 430; y += 45)
        if (free(r.balls, x, y)) {
          cue = { x, y }
          break
        }
  }
  const { x, y } = cue,
    side = r.sides[i],
    black = cleared(r.balls, side)
  if (!r.count) return { op: 'shoot', value: { x, y, angle: 0, power: 97 } }
  const options = []
  const blocked = (u, v, skip) =>
    r.balls.some((b) => {
      if (!b || !b.n || b === skip) return false
      const dx = v.x - u.x,
        dy = v.y - u.y,
        t = ((b.x - u.x) * dx + (b.y - u.y) * dy) / (dx * dx + dy * dy)
      return (
        t > 0 &&
        t < 1 &&
        Math.hypot(b.x - u.x - t * dx, b.y - u.y - t * dy) < 2 * R
      )
    })
  for (const b of r.balls) {
    if (
      !b ||
      !b.n ||
      (black ? b.n !== 8 : b.n === 8 || (side && group(b.n) !== side))
    )
      continue
    for (const [call, [px, py]] of pockets.entries()) {
      const d = Math.hypot(px - b.x, py - b.y),
        dx = (px - b.x) / d,
        dy = (py - b.y) / d
      const ghost = { x: b.x - 2 * R * dx, y: b.y - 2 * R * dy }
      const l = Math.hypot(ghost.x - x, ghost.y - y),
        cos = ((ghost.x - x) * dx + (ghost.y - y) * dy) / (l || 1)
      const penalty =
        (blocked(cue, ghost, b) ? 3 : 0) +
        (blocked(b, { x: px, y: py }, b) ? 1 : 0)
      const target = cos < 0.28 ? b : ghost
      options.push({
        rank: cos - penalty - (l + d) / 1400,
        call,
        angle: Math.atan2(target.y - y, target.x - x),
      })
    }
  }
  const best = options.sort((a, b) => b.rank - a.rank)[0]
  return {
    op: 'shoot',
    value: {
      x,
      y,
      call: best.call,
      angle:
        best.angle +
        (Math.random() - 0.5) *
          (difficulty === 'Easy'
            ? 0.18
            : difficulty === 'Hard'
              ? 0.008
              : 0.026),
      power: 54 + random(22),
    },
  }
}
function drive(r, i, difficulty) {
  const car = { ...r.cars[i] },
    at = car.t
  if (car.d >= lengthM) return
  let keys = ''
  const until = Math.min(1800, Math.floor((Date.now() - r.go) / 50))
  while (car.t < until && car.d < lengthM) {
    const o = gate(Math.max(0, Math.ceil((car.d - 79.99999) / 75)), r.seed)
    const goal =
      difficulty === 'Easy' ? 0 : o.turbo ? o.x : o.x === 0 ? 0.55 : 0
    const key = Math.abs(car.x - goal) < 0.08 ? 1 : goal > car.x ? 2 : 0
    step(car, key, r.seed)
    keys += key
  }
  if (keys) return { op: 'drive', value: { at, keys } }
}
function cricket(r, difficulty) {
  const ball = r.delivery
  if (r.phase === 'toss') return { op: random(2) ? 'bat' : 'bowl', ball }
  if (r.phase === 'bowl') {
    if (r.last && Date.now() - r.last.at < 1900) return
    return {
      op: 'deliver',
      ball,
      value: {
        line: (random(81) - 40) / 100,
        length: 1 + random(60) / 10,
        pace: 95 + random(51),
        spin: random(3) - 1,
      },
    }
  }
  if (Date.now() - r.flight.at < r.flight.contact + 110) return
  return {
    op: 'swing',
    ball,
    value: {
      time:
        r.flight.contact +
        (Math.random() - 0.5) *
          (difficulty === 'Easy' ? 360 : difficulty === 'Hard' ? 85 : 205),
      aim: random(141) - 70,
      loft: !!random(2),
    },
  }
}
function ludoValue(r, i, k) {
  const n = r.pawns[i][k] < 0 ? 0 : r.pawns[i][k] + r.die,
    spot = square(r, i, n)
  const capture =
    n < 51 &&
    !safe.includes(spot) &&
    r.pawns.some(
      (ps, j) =>
        j !== i && ps.some((p) => p >= 0 && p < 51 && square(r, j, p) === spot),
    )
  return (
    (n === 56 ? 100 : 0) +
    (capture ? 60 : 0) +
    (safe.includes(spot) ? 12 : 0) +
    n / 5
  )
}
function action(r, i, difficulty) {
  if (r.kind === 'snow') {
    const c={...r.cars[i]}, at=c.t; let keys=''
    const until=Math.min(snowTicks,Math.floor((Date.now()-r.go)/50))
    while(c.t<until && c.d<snowLength){ const key=snowBot(c,r.seed,difficulty);snowStep(c,key,r.seed);keys+=key.toString(36) }
    if(keys)return {op:'drive',value:{at,keys}}
    return
  }
  if (r.kind === 'surf') return surfBot(r, i, difficulty)
  if (r.kind === 'lfg') return lfgBot(r, i)
  if (r.kind === 'business') return businessBot(r, i, difficulty)
  if (r.kind === 'racing') return drive(r, i, difficulty)
  if (r.kind === 'blackjack' && r.stage === 'bets')
    return r.stake[i] === null
      ? { op: 'wager', value: Math.min(20, r.balance[i]) }
      : null
  if (r.picks) return partyMove(r, i)
  if (r.turn !== i || r.readyAt > Date.now()) return
  switch (r.kind) {
    case 'rummy':
      return rummy(r, i, difficulty)
    case 'pool':
      return shoot(r, i, difficulty)
    case 'chess':
      return chess(r, difficulty)
    case 'cricket':
      return cricket(r, difficulty)
    case 'bowling':
      return {
        op: 'bowl',
        value: {
          x: 0,
          aim:
            (Math.random() - 0.5) *
            (difficulty === 'Easy' ? 1.4 : difficulty === 'Hard' ? 0.25 : 0.9),
          hook: (random(40) - 20) / 100,
          power: 70 + random(31),
        },
      }
    case 'snakes':
      return { op: 'roll' }
    case 'ludo':
      return r.die
        ? {
            op: 'move',
            value:
              difficulty === 'Easy'
                ? r.legal[random(r.legal.length)]
                : [...r.legal].sort(
                    (a, b) => ludoValue(r, i, b) - ludoValue(r, i, a),
                  )[0],
          }
        : { op: 'roll' }
    case 'blackjack': {
      const cards = r.lanes[i][r.index].cards,
        points = total(cards),
        up = value(r.dealer[0]),
        legal = choices(r, i)
      if (difficulty === 'Easy') return { op: points < 15 ? 'hit' : 'stand' }
      if (difficulty === 'Hard') {
        if (legal.includes('split') && ['A', '8'].includes(cards[0][0]))
          return { op: 'split' }
        if (legal.includes('double') && points === 11 && up < 11)
          return { op: 'double' }
        const soft =
          cards.some((c) => c[0] === 'A') &&
          cards.reduce((s, c) => s + value(c), 0) === points
        return {
          op: soft
            ? points < 18
              ? 'hit'
              : 'stand'
            : points >= 17 || (points >= 12 && up >= 4 && up <= 6)
              ? 'stand'
              : 'hit',
        }
      }
      return { op: points < 17 ? 'hit' : 'stand' }
    }
    case 'teen':
      return {
        op:
          r.balance[i] < r.stake
            ? 'pack'
            : r.steps >= 4
              ? 'show'
              : r.balance[i] >= r.stake * 2 && !random(5)
                ? 'double'
                : 'play',
      }
  }
}
export function playBot(g) {
  if (!g.solo || g.paused || g.ps[0]?.bot || g.ps[0]?.left) return false
  if (g.think?.seq === g.seq && Date.now() < g.think.until) return false
  const p = g.ps[g.turn]
  if (p?.bot) {
    const decision = poker(g, p)
    const street = { 0: 'Pre-flop', 3: 'Flop', 4: 'Turn', 5: 'River' }[
      g.board.length
    ]
    const paid = Math.min(p.stack, (decision.n ?? g.price) - p.bet)
    const action =
      decision.type === 'fold'
        ? 'Folded'
        : decision.type === 'raise'
          ? 'Raised to ' + decision.n
          : paid
            ? 'Matched ' + paid
            : 'Checked'
    g.lastPlay = {
      hand: g.hand,
      seq: g.seq,
      street,
      name: p.name,
      action:
        action +
        (decision.type !== 'fold' && paid === p.stack ? ' · All in' : ''),
    }
    move(g, p.id, { ...decision, seq: g.seq })
    return true
  }
  const r = g.round
  if (!r || r.done) return false
  for (const [i, id] of r.players.entries()) {
    if (!id.startsWith('bot:')) continue
    const a = action(r, i, g.difficulty || 'Medium')
    if (!a) continue
    move(g, id, {
      type: 'night',
      seq: g.seq,
      round: r.id,
      phaseNo: r.phaseNo,
      ...a,
    })
    if (!r.done && r.kind === 'rummy') {
      const face = (c) =>
        c === 'X'
          ? 'Joker'
          : (c[0] === 'T' ? '10' : c[0]) + '♠♥♦♣'['shdc'.indexOf(c[1])]
      r.message =
        r.names[i] +
        (a.op === 'stock'
          ? ' drew from the deck.'
          : a.op === 'open'
            ? ' picked up ' + face(r.pickup)
            : ' discarded ' + face(r.pile.at(-1)))
    }
    if (!r.done && r.kind === 'teen' && ['play', 'double'].includes(a.op))
      r.message =
        r.names[i] +
        (a.op === 'double' ? ' doubled to ' : ' played ') +
        r.stake +
        ' chips.'
    if (a.answer) r.message = r.names[i] + ' · ' + a.answer
    return true
  }
  return false
}
