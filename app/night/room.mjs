import { creditTambola, refundTambola, ledgerFor } from './tambola.mjs'
import { prepareContent, canonical } from './content.mjs'
import { begin, arcade, arcadeTick } from './arcade.mjs'
import {
  blackjackStart,
  blackjack,
  blackjackTimeout,
  autoStand,
} from './blackjack.mjs'
import { pool, poolStart } from './pool.mjs'
import { lfg, lfgStart, lfgEnd, lfgLeave } from './lfg.mjs'
import { surf, surfStart, surfEnd, surfLeave } from './surf.mjs'
import {
  business,
  businessStart,
  businessTimeout,
  businessLeave,
} from './business.mjs'
import { catalog, valid } from './catalog.mjs'
import { check, random } from './core.mjs'
import { cricket, cricketStart, timeout } from './cricket/match.mjs'
import { ludo, ludoStart } from './board.mjs'
import { rummy, teen, rummyStart, teenStart } from './cards.mjs'
import { party, partyStart } from './party.mjs'
import { idle } from '../social.mjs'
export function setup(a) {
  return {
    mode: valid(a.mode) ? a.mode : 'poker',
    title: String(a.title || '')
      .trim()
      .slice(0, 32),
  }
}
export function record(g, names, winners, ids) {
  g.matches = [
    {
      key: crypto.randomUUID(),
      at: Date.now(),
      mode: g.mode || 'poker',
      names,
      winners,
    },
    ...(g.matches || []),
  ].slice(0, 80)
  const { key, at, mode } = g.matches[0]
  const players = ids.flatMap((id, i) =>
    String(id).startsWith('member:')
      ? [{ uid: id.slice(7), won: winners.includes(names[i]) }]
      : [],
  )
  if (!g.solo && players.length)
    g.accountResult = { key, at, mode, title: g.title || '', players }
}
export function night(g, p, a) {
  const host = p.id === g.host,
    r = g.round,
    live = r && !r.done
  check(g.turn < 0, 'Finish the poker hand first.')
  if (a.op === 'propose' || a.op === 'vote' || a.op === 'cancel') {
    check(!live, 'Finish the current round first.')
    if (a.op === 'cancel') {
      check(host)
      g.proposal = null
      return
    }
    if (a.op === 'propose') {
      check(
        host &&
          !g.proposal &&
          valid(a.value) &&
          a.value !== (g.mode || 'poker'),
      )
      g.proposal = {
        key: crypto.randomUUID(),
        mode: a.value,
        yes: [p.name],
        no: [],
      }
    } else {
      const v = g.proposal
      check(v && v.key === a.key && ![...v.yes, ...v.no].includes(p.name))
      v[a.value === true ? 'yes' : 'no'].push(p.name)
    }
    const v = g.proposal,
      n = g.ps.filter((q) => !q.left && !q.bot && !idle(q)).length
    if (v.yes.length > n / 2) {
      Object.assign(g, {
        mode: v.mode,
        first: -1,
        proposal: null,
        round: null,
        award: null,
        hand: 0,
        board: [],
        show: false,
        result: [],
        log: [],
        dealer: -1,
      })
      for (const q of g.ps)
        Object.assign(q, {
          ready: false,
          won: false,
          bet: 0,
          total: 0,
          cards: [],
          status: '',
          fold: false,
        })
    } else if (v.no.length >= n / 2) g.proposal = null
    return
  }
  check(g.mode && g.mode !== 'poker' && !g.proposal)
  if (
    g.mode === 'tambola' &&
    ['ticketPrice', 'tickets', 'callSeconds'].includes(a.op)
  ) {
    check(!live && a.seq === g.seq, 'Finish this round first.')
    if (a.op === 'callSeconds') {
      check(
        host && [10, 15, 20, 30].includes(a.value),
        'Choose 10, 15, 20 or 30 seconds.',
      )
      g.tambolaSeconds = a.value
    } else if (a.op === 'ticketPrice') {
      check(
        host && Number.isInteger(a.value) && a.value >= 1 && a.value <= 1000,
        'Ticket price must be 1–1,000 chips.',
      )
      g.ticketPrice = a.value
    } else {
      check(
        Number.isInteger(a.value) && a.value >= 0 && a.value <= 3,
        'Choose zero to three tickets.',
      )
      check(
        p.stack >= a.value * (g.ticketPrice || 5),
        'Not enough chips for these tickets.',
      )
      ;(g.tambolaOrders ??= {})[p.name] = a.value
    }
    return
  }
  if (a.op === 'start') {
    check(host && !live && a.seq === g.seq)
    const [, , min, max] = catalog[g.mode]
    const seats = g.ps
      .filter(
        (q) =>
          !q.left &&
          !idle(q) &&
          !q.away &&
          (g.mode !== 'teen' || q.stack > g.blind) &&
          (g.mode !== 'blackjack' || q.stack > 0) &&
          (g.mode !== 'tambola' ||
            ((g.tambolaOrders?.[q.name] ?? 1) > 0 &&
              q.stack >=
                (g.tambolaOrders?.[q.name] ?? 1) * (g.ticketPrice || 5))),
      )
      .slice(0, max)
    check(
      seats.length >= min,
      'Need ' +
        min +
        ' active players' +
        (g.mode === 'teen' ? ' with more chips than the boot' : '') +
        '.',
    )
    const turn = ((g.first ?? -1) + 1) % seats.length
    g.first = turn
    const round = (g.round = {
      kind: g.mode,
      id: crypto.randomUUID(),
      players: seats.map((q) => q.id),
      names: seats.map((q) => q.name),
      turn,
      message: 'Round started',
      previous: r?.question,
    })
    if (['pool', 'blackjack'].includes(g.mode)) round.seconds = g.seconds || 60
    if (g.mode === 'blackjack') {
      g.pending = []
      round.initial = seats.map((q) => q.stack)
    }
    if (g.mode === 'tambola') {
      round.callSeconds = g.tambolaSeconds || 15
      round.ticketPrice = g.ticketPrice || 5
      round.ticketCounts = seats.map((q) => g.tambolaOrders?.[q.name] ?? 1)
      round.costs = round.ticketCounts.map((n) => n * round.ticketPrice)
      round.pot = round.costs.reduce((a, b) => a + b, 0)
      seats.forEach((q, i) => {
        q.stack -= round.costs[i]
        const ledger = ledgerFor(g, q.name)
        ledger.spent += round.costs[i]
      })
    }
    if (g.mode === 'teen') {
      round.boot = g.blind
      round.initial = seats.map((q) => q.stack)
    }
    ;(
      ({
        pool: poolStart,
        chess: begin,
        racing: begin,
        snow: begin,
        surf: (round) => surfStart(round, a.stop),
        lfg: (round) => lfgStart(round, g.difficulty),
        business: (round) =>
          businessStart(round, { limit: a.limit, seconds: g.seconds }),
        tambola: begin,
        bowling: begin,
        snakes: begin,
        blackjack: blackjackStart,
        ludo: ludoStart,
        cricket: cricketStart,
        rummy: rummyStart,
        teen: teenStart,
      })[g.mode] || partyStart
    )(round)
    if (g.mode === 'cricket') {
      round.overs = [1, 2, 5].includes(a.overs) ? a.overs : 2
      round.lives = [1, 2, 3, 5].includes(a.lives) ? a.lives : 2
    }
    if (r?.kind === 'draw' && r.secret) {
      const recent = ((g.contentRecent ??= {}).draw ??= [])
      const key = canonical(r.secret)
      if (!recent.includes(key)) recent.push(key)
    }
    prepareContent(g)
    delete round.previous
    return
  }
  check(live && r.id === a.round)
  if (g.solo && r.practiceClue && host && a.op === 'reveal') {
    r.done = true
    r.winners = []
    r.turn = -1
    r.message = 'Answer · ' + r.secret
    return
  }
  if (a.op === 'abort') {
    check(
      host && !['teen', 'blackjack'].includes(r.kind),
      'Finish the hand first.',
    )
    if (r.kind === 'tambola') refundTambola(g, r)
    g.round = null
    return
  }
  const i = r.players.indexOf(p.id)
  check(i >= 0, 'Wait for the next round.')
  if (
    !(['racing','snow'].includes(r.kind) && a.op === 'drive') &&
    !(['surf', 'lfg'].includes(r.kind) && a.op === 'ride') &&
    !(r.kind === 'blackjack' && a.op === 'wager') &&
    !['pick', 'guess', 'see', 'stroke'].includes(a.op)
  )
    check(g.seq === a.seq, 'The game changed. Try again.')
  ;(
    ({
      chess: arcade,
      racing: arcade,
      snow: arcade,
      surf,
      lfg,
      business,
      bowling: arcade,
      snakes: arcade,
      blackjack,
      pool,
      ludo,
      cricket,
      rummy,
      teen,
    })[r.kind] || party
  )(r, i, a)
  if (r.done) settle(g, r)
}
export function settle(g, r) {
  if (r.kind === 'tambola') creditTambola(g, r)
  if (r.kind === 'blackjack') {
    if (r.stage === 'cancelled') return
    r.players.forEach((id, i) => {
      const p = g.ps.find((q) => q.id === id)
      if (p) p.stack = r.balance[i]
      else (g.departed ??= {})[id] = r.balance[i]
    })
    const seats = r.players.map((_, i) => i).filter((i) => r.stake[i] > 0)
    record(
      g,
      seats.map((i) => r.names[i]),
      r.winners.map((i) => r.names[i]),
      seats.map((i) => r.players[i]),
    )
    return
  }
  const winners = r.winners.map((i) => r.names[i])
  if (r.kind === 'teen')
    r.names.forEach((n, i) => {
      const q = g.ps.find((q) => q.id === r.players[i] && !q.left)
      if (q) q.stack = r.balance[i]
    })
  record(g, r.names, winners, r.players)
  if (winners.length) {
    const target = r.names.find((n) => !winners.includes(n))
    r.commentary = {
      at: Date.now(),
      winners: winners.map((name) => ({ name })),
      praise: [
        'Someone put the chai on. That deserves a replay!',
        'Full marks. Even the group chat went quiet!',
        'Straight into the family WhatsApp highlights!',
      ][random(3)],
      roast: target
        ? {
            name: target,
            line: [
              'the comeback is still stuck in Silk Board traffic.',
              'even the chai had a better chance of staying hot.',
              'save that strategy for April 1st.',
            ][random(3)],
          }
        : null,
    }
  }
}
export function roundView(r, id) {
  if (!r) return null
  const {
    players,
    picks,
    hands,
    ticketSets,
    stock,
    pile,
    pickup,
    roles,
    reports,
    secret,
    drawPlan,
    challenge,
    botClaims,
    botReply,
    ...safe
  } = r
  const i = players.indexOf(id)
  return {
    ...safe,
    ...(r.go ? { raceAge: Date.now() - r.go } : {}),
    ...(r.readyAt ? { wait: Math.max(0, r.readyAt - Date.now()) } : {}),
    ...(r.deadline ? { timeLeft: Math.max(0, r.deadline - Date.now()) } : {}),
    ...(r.kind === 'pool' && r.shot ? { elapsed: Date.now() - r.shot.at } : {}),
    i,
    submitted: picks?.[i] != null,
    ...(r.kind === 'tambola'
      ? {
          tickets:
            i >= 0 ? ticketSets?.[i] || [hands?.[i]].filter(Boolean) : [],
          revealMs: Math.max(0, 3000 - (Date.now() - (r.calledAt || 0))),
        }
      : {}),
    top: pile?.at(-1),
    remaining: stock?.length,
    cards:
      i >= 0 && hands && (!r.seen || r.seen[i] || r.reveal?.includes(i))
        ? hands[i]
        : [],
    showdown: r.reveal?.map((j) => ({ name: r.names[j], cards: hands[j] })),
    clue:
      r.done || (r.turn === i && ['act', 'draw'].includes(r.kind))
        ? secret
        : undefined,
    role: roles?.[i],
    report: reports?.[i],
    roles: r.done ? roles : undefined,
    team:
      roles?.[i] === 'Mafia'
        ? roles.flatMap((x, j) => (x === 'Mafia' ? [j] : []))
        : [],
  }
}
export function depart(g, p) {
  g.proposal = null
  const r = g.round
  if (!r || r.done || !r.names.includes(p.name)) return
  if (r.kind === 'tambola') {
    creditTambola(g, r)
    return
  }
  if (r.kind === 'blackjack') {
    const seat = r.players.indexOf(p.id)
    if (seat < 0) return
    p.stack = r.balance[seat]
    ;(r.gone ??= []).push(seat)
    autoStand(r, seat)
    if (r.done) settle(g, r)
    return
  }
  if (['surf', 'lfg'].includes(r.kind)) {
    ;(r.kind === 'surf' ? surfLeave : lfgLeave)(r, r.players.indexOf(p.id))
    if (r.done) settle(g, r)
    return
  }
  if (r.kind === 'business') {
    businessLeave(r, r.players.indexOf(p.id))
    if (r.done) settle(g, r)
    return
  }
  if (r.kind !== 'teen') {
    if (r.kind === 'tambola') refundTambola(g, r)
    g.round = null
    return
  }
  const i = r.players.indexOf(p.id)
  p.stack = r.balance[i]
  if (!r.packed.includes(i)) {
    teen(r, i, { op: 'pack' }, true)
    if (r.done) settle(g, r)
  }
}

export function advanceClock(g) {
  const r = g.round
  if (r && !r.done && ['surf', 'lfg'].includes(r.kind)) {
    if (Date.now() < r.deadline) return false
    ;(r.kind === 'surf' ? surfEnd : lfgEnd)(r)
  } else if (r && !r.done && r.kind === 'business') {
    // Solo players can take as long as they like.
    if (g.solo && !String(r.players[r.turn]).startsWith('bot:')) return false
    if (Date.now() < r.deadline) return false
    businessTimeout(r)
  } else if (
    r &&
    !r.done &&
    ['racing', 'snow', 'tambola'].includes(r.kind)
  ) {
    if (Date.now() < r.deadline) return false
    arcadeTick(r)
    if (r.kind === 'tambola') creditTambola(g, r)
  } else if (r && !r.done && ['pool', 'blackjack'].includes(r.kind)) {
    if (r.kind === 'pool' && !r.deadline) {
      r.seconds = g.seconds || 60
      r.deadline = Date.now() + r.seconds * 1000
      g.seq++
      return true
    }
    if (!r.deadline || Date.now() < r.deadline) return false
    if (r.kind === 'pool') {
      r.turn = 1 - r.turn
      r.hand = true
      r.message = 'Shot clock expired · Ball in hand'
      r.timeouts = (r.timeouts || 0) + 1
      delete r.shot
      r.deadline = Date.now() + r.seconds * 1000
    } else blackjackTimeout(r)
  } else if (!timeout(g.round)) return false
  if (g.round.done) settle(g, g.round)
  g.seq++
  return true
}
