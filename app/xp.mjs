// Compute from deduplicated, server-recorded results, including earlier games.
export function progress(games) {
  const xp = games.reduce((sum, g) => sum + 5 * g.played + 20 * g.wins, 0)
  const level = 1 + Math.floor(xp / 100)
  const title =
    level >= 25
      ? 'Chai Legend'
      : level >= 15
        ? 'Table Ace'
        : level >= 8
          ? 'Chai Captain'
          : level >= 4
            ? 'Regular'
            : 'Rookie'
  return { xp, level, title, earned: xp % 100, left: 100 - (xp % 100) }
}
