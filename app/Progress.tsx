import { useState, useEffect, useRef } from 'react'
import { Trophy } from 'lucide-react'
import { member } from './session'
import { progress } from './xp.mjs'
import './progress.css'
export function Medal({ games, compact = false }) {
  const { level, title, xp, left, earned } = progress(games)
  return (
    <div className={'xpCard ' + (compact ? 'miniXP' : '')}>
      <div className="xpSeal">
        <Trophy size={18} />
        {level}
      </div>
      <div>
        <div className="xpLabel">
          <b>
            Level {level} · {title}
          </b>
          <strong>{xp.toLocaleString()} XP</strong>
        </div>
        <progress max="100" value={earned} aria-label="Level progress" />
        <small>
          {left} XP to level {level + 1}
          {!compact && ' · 5 XP per game + 20 per win'}
        </small>
      </div>
    </div>
  )
}
export function useReward(account, g) {
  const [reward, set] = useState('')
  const key = g?.matches?.[0]?.key
  const last = useRef(null)
  const user = account.data?.me?.handle
  useEffect(() => {
    const previous = last.current
    last.current = { room: g?.code, key, user }
    set('')
    if (
      !user ||
      !key ||
      previous?.room !== g.code ||
      previous.user !== user ||
      previous.key === key
    )
      return
    let active = true
    const before = progress(account.data.games)
    member({ op: 'load' })
      .then((fresh) => {
        const {games}=fresh
        if (!active || !games) return
        const after = progress(games)
        account.set((old) =>
          old?.me?.handle === user ? { ...old, ...fresh } : old,
        )
        if (after.xp > before.xp)
          set(
            '+' +
              (after.xp - before.xp) +
              ' XP · ' +
              (after.level > before.level ? 'Level up! ' : '') +
              'Level ' +
              after.level +
              ' · ' +
              after.title,
          )
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [key, g?.code, user])
  return reward
}
