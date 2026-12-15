import { useEffect, useState } from 'react'
import { Timer } from 'lucide-react'
export default function TurnClock({ r }) {
  const [left, set] = useState(Math.ceil(r.timeLeft / 1000))
  useEffect(() => {
    const end = performance.now() + r.timeLeft
    const tick = () =>
      set(Math.max(0, Math.ceil((end - performance.now()) / 1000)))
    tick()
    const interval = setInterval(tick, 200)
    return () => clearInterval(interval)
  }, [r.timeLeft, r.deadline])
  if (!r.deadline) return null
  return (
    <span
      role="timer"
      className={'shotTime ' + (left <= 10 ? 'urgentClock' : '')}
    >
      <Timer size={15} />
      {Math.min(left, r.seconds)}s
    </span>
  )
}
