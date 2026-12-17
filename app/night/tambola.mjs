export function ledgerFor(g, name, spent = 0) {
  const ledger = (g.tambolaLedger ??= {})
  if (!Object.hasOwn(ledger, name))
    Object.defineProperty(ledger, name, {
      value: { spent, won: 0 },
      enumerable: true,
      writable: true,
      configurable: true,
    })
  return ledger[name]
}
export const tambolaPrizes = [
  ['Early five', 10],
  ['Four corners', 10],
  ['Top line', 10],
  ['Middle line', 10],
  ['Bottom line', 10],
  ['Full house', 50],
]
export function prizeAmounts(pot) {
  const amounts = Object.fromEntries(
    tambolaPrizes.map(([name, percent]) => [
      name,
      Math.floor((pot * percent) / 100),
    ]),
  )
  amounts['Full house'] +=
    pot - Object.values(amounts).reduce((a, b) => a + b, 0)
  return amounts
}
export function winsTicket(h, called, label) {
  const marked = (n) => n > 0 && called.includes(n)
  if (label === 'Early five') return h.filter(marked).length >= 5
  if (label === 'Full house') return h.filter(marked).length === 15
  if (label === 'Four corners') {
    const top = h.slice(0, 9).filter(Boolean),
      bottom = h.slice(18).filter(Boolean)
    return [top[0], top.at(-1), bottom[0], bottom.at(-1)].every(marked)
  }
  const row = ['Top line', 'Middle line', 'Bottom line'].indexOf(label)
  return row >= 0 && h.slice(row * 9, row * 9 + 9).filter(marked).length === 5
}
// Credit deltas, rather than replace balances, so lending remains safe.
export function creditTambola(g, r) {
  if (!r.pot) return
  r.credited ??= r.players.map(() => 0)
  r.players.forEach((id, i) => {
    const delta = r.payouts[i] - r.credited[i]
    if (!delta) return
    const p = g.ps.find((p) => p.id === id)
    if (p) p.stack += delta
    else (g.departed ??= {})[id] = (g.departed[id] || 0) + delta
    const ledger = ledgerFor(g, r.names[i], r.costs[i])
    ledger.won += delta
    r.credited[i] += delta
  })
}
export function refundTambola(g, r) {
  if (!r.pot || r.refunded) return
  creditTambola(g, r)
  const remaining = r.pot - r.payouts.reduce((a, b) => a + b, 0)
  const refunds = r.costs.map((n) => Math.floor((remaining * n) / r.pot))
  let spare = remaining - refunds.reduce((a, b) => a + b, 0)
  for (let i = 0; spare > 0; i++, spare--) refunds[i % refunds.length]++
  r.players.forEach((id, i) => {
    const p = g.ps.find((p) => p.id === id)
    const ledger = g.tambolaLedger?.[r.names[i]]
    if (ledger) ledger.spent -= refunds[i]
    if (p) p.stack += refunds[i]
    else (g.departed ??= {})[id] = (g.departed[id] || 0) + refunds[i]
  })
  r.refunded = true
}
