import { progress } from './xp.mjs'
export const rewards = [
  { key: 'classic', kind: 'theme', level: 1, name: 'Chai house', icon: '☕' },
  {
    key: 'midnight',
    kind: 'theme',
    level: 2,
    name: 'Midnight club',
    icon: '🌙',
  },
  { key: 'plum', kind: 'theme', level: 4, name: 'Velvet lounge', icon: '🔮' },
  { key: 'none', kind: 'flair', level: 1, name: 'Original', icon: '○' },
  { key: 'star', kind: 'flair', level: 2, name: 'Rising star', icon: '⭐' },
  { key: 'crown', kind: 'flair', level: 5, name: 'Chai royalty', icon: '👑' },
  {
    key: 'classic',
    kind: 'celebration',
    level: 1,
    name: 'Golden glow',
    icon: '✨',
  },
  {
    key: 'sparkle',
    kind: 'celebration',
    level: 3,
    name: 'Star shower',
    icon: '🌟',
  },
]
export function unlocks(games, choices = {}) {
  const { level } = progress(games)
  const result = { theme: 'classic', flair: 'none', celebration: 'classic' }
  for (const kind of Object.keys(result))
    if (
      rewards.some(
        (r) => r.kind === kind && r.key === choices[kind] && r.level <= level,
      )
    )
      result[kind] = choices[kind]
  return result
}
export function stats(history = []) {
  let current = 0,
    best = 0,
    run = 0
  for (const row of history) {
    if (row.won) {
      run++
      best = Math.max(best, run)
    } else run = 0
  }
  for (const row of history) {
    if (!row.won) break
    current++
  }
  return { current, best }
}
