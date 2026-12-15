// All inputs here describe a completed public action. Never pass a hand to the model.
const jokes = {
  Raise: [
    [
      'That raise came with its own interval fight.',
      'Raised like the landlord after one coat of paint.',
      'That raise needs its own chair at the table.',
    ],
    [
      'Aa raise enti, cinema budget penchutunnava?',
      'Antha raise chesav, ippudu chai kooda EMI lo ne!',
      'Raise chusaka naa calculator ki chematalu pattayi!',
    ],
  ],
  Match: [
    [
      'Matched faster than the family group forwards good morning.',
      'Matching chips like socks on laundry day.',
      'Same order again? Even the waiter saw that coming.',
    ],
    [
      'Match chesava, pakkodi paper choosi raasava?',
      'Vaadu entha ante nuvvu anthe, sontha alochana leda?',
      'Match cheyyadaniki intha alochana enduku ra?',
    ],
  ],
  Check: [
    [
      'Even the security guard checks less often.',
      'Checked like a manager checking in on a Friday.',
      'That check had the energy of a cancelled meeting.',
    ],
    [
      'Check meeda check, traffic police aa nuvvu?',
      'Check cheyadaniki kooda muhurtham chusava?',
      'Check chesav, chai bill evaru kattali mari?',
    ],
  ],
  Fold: [
    [
      'Folded faster than a plastic chair after a wedding.',
      'That exit was smoother than leaving a family function.',
      'Folded like the last dosa on the tawa.',
    ],
    [
      'Appude fold aa? Trailer kooda avvaledu!',
      'Fold chesi pakkaki vellipoyav, chai teeskura mari.',
      'Antha buildup icchi fold chesava?',
    ],
  ],
  open: [
    [
      'One person’s discard is apparently your shopping list.',
      'Straight to the clearance rack again?',
      'Picked that up like a free sample at the mall.',
    ],
    [
      'Vaadu vadilesina card kosam intha aaratama?',
      'Paatha card ki kottha yajamaani vachadu!',
      'Pakkodu padesina card neeku pandaga ayindi!',
    ],
  ],
  stock: [
    [
      'Mystery parcel ordered. Returns look complicated.',
      'Another blind date with the deck.',
      'Picked the surprise box like a game show finalist.',
    ],
    [
      'Kallu moosukoni teesav, devudi meeda bharama?',
      'Kottha card kosam intha suspense avasarama?',
      'Deck lo emundo neeke teliyali mari!',
    ],
  ],
  discard: [
    [
      'There goes another card without a farewell speech.',
      'That card lasted less than a New Year resolution.',
      'Decluttering one card at a time.',
    ],
    [
      'Aa card ni ala bayataki pampinchesav enti?',
      'Oka card ki veedkolu, migatha vaatiki meeting aa?',
      'Padesina card ki kooda oka katha undi le!',
    ],
  ],
}
export function liveMove(g, id, a, coin = Math.random()) {
  if (!g.liveBanter || !g.banter) return
  const r = g.round,
    poker = g.mode === 'poker'
  if (poker ? g.turn < 0 : g.mode !== 'rummy' || !r || r.done) {
    delete g.quip
    return
  }
  if (
    poker
      ? !['call', 'raise', 'fold'].includes(a.type)
      : a.type !== 'night' || !['stock', 'open', 'discard'].includes(a.op)
  )
    return
  const hand = poker ? 'p' + g.hand : r.id,
    now = Date.now()
  const m = poker ? g.movesThisHand.at(-1) : null
  const action = poker ? m?.action : a.op
  if (!jokes[action]) return
  const history = (g.quipMemory ??= { lines: [], at: 0 })
  if (history.hand !== hand) {
    history.hand = hand
    history.count = 0
    history.moves = 0
    delete g.quip
  }
  history.moves++
  if (history.count >= (poker ? 1 : 3) || now - history.at < 18000) return
  const special =
    action === 'Raise' || action === 'open' || m?.allIn || m?.elapsed > 10
  if (coin > (special ? 0.86 : 0.43) && history.moves < (poker ? 4 : 5)) return
  const pool = jokes[action][g.language === 'Telugu' ? 1 : 0]
  const recent = pool.filter((s) => !history.lines.includes(s))
  const choices = recent.length ? recent : pool
  const fallback = choices[Math.floor(Math.random() * choices.length)]
  const facts = poker
    ? {
        game: 'Poker',
        action,
        street: m.street,
        chips: m.bet,
        seconds: m.elapsed,
        allIn: m.allIn,
        blind: g.blind,
      }
    : {
        game: 'Indian Rummy',
        action,
        move: history.moves,
        ...(action === 'discard' ? { discardRank: r.pile.at(-1)[0] } : {}),
        closedDeckRemaining: r.stock.length,
      }
  history.count++
  history.at = now
  const key = crypto.randomUUID()
  g.quip = {
    key,
    hand,
    at: now,
    player: g.ps.find((p) => p.id === id).name,
    action,
    pending: true,
  }
  return { key, facts, fallback }
}
export function liveActive(g) {
  return (
    g.quip &&
    Date.now() - g.quip.at < 14000 &&
    (g.mode === 'poker'
      ? g.turn >= 0 && g.quip.hand === 'p' + g.hand
      : g.mode === 'rummy' && !g.round?.done && g.quip.hand === g.round?.id)
  )
}
