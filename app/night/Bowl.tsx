import { useEffect, useRef, useState } from 'react'
import { sportAudio } from './sport-audio.mjs'
import { bowlDuration } from './sports.mjs'
import { bowlScene } from './bowl-scene.mjs'
export default function Bowl({ r, act, own, anim, soundOn }) {
  const [v, set] = useState({ x: 0, aim: 0, hook: 0 }),
    [power, meter] = useState(75),
    [replay, replayShot] = useState(0),
    [replaying, setReplaying] = useState(false),
    [error, setError] = useState(''),
    [impact, setImpact] = useState(false)
  const canvas = useRef(null),
    live = useRef(null),
    audio = useRef(null),
    sound = useRef(soundOn)
  sound.current = soundOn
  live.current = { r, v: { ...v, power }, anim, replay }
  useEffect(() => {
    let scene, frame
    audio.current = sportAudio()
    const unlock = () => {
      if (sound.current) audio.current?.unlock()
    }
    window.addEventListener('pointerdown', unlock)
    try {
      scene = bowlScene(canvas.current)
    } catch {
      setError(
        '3D graphics could not start. Enable hardware acceleration or try a newer browser.',
      )
      window.removeEventListener('pointerdown', unlock)
      audio.current.dispose()
      return
    }
    const draw = (now) => {
      const p = live.current
      scene.draw(p.r, p.v, p.anim, p.replay, now)
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      scene.dispose()
      audio.current.dispose()
      window.removeEventListener('pointerdown', unlock)
    }
  }, [r.id])
  useEffect(() => {
    if (!replaying) return
    const t = setTimeout(() => setReplaying(false), bowlDuration + 100)
    return () => clearTimeout(t)
  }, [replay, replaying])
  useEffect(() => {
    setReplaying(false)
  }, [r.throw?.no])
  useEffect(() => {
    setImpact(false)
    if (!anim || !r.throw) return
    if (sound.current) audio.current?.roll()
    const t = setTimeout(
      () => {
        setImpact(true)
        if (sound.current && r.throw.hit.length) audio.current?.impact()
      },
      Math.max(0, 2400 - (bowlDuration - r.wait)),
    )
    return () => clearTimeout(t)
  }, [r.throw?.no, anim])
  const turn = r.turn < 0 ? 0 : r.turn,
    player = anim && r.throw ? r.throw.i : turn
  const locked = !own || replaying
  return (
    <div className="bowlingStudio">
      <div className="bowlViewport">
        <canvas
          ref={canvas}
          aria-label="3D bowling alley with trajectory preview"
        />
        <div className="laneHUD">
          <span>
            CHAI LANES <b>03</b>
          </span>
          <span>
            FRAME <b>{r.frames[player].length} / 10</b>
          </span>
        </div>
        <div className="laneCaption" aria-live="polite">
          {replaying
            ? 'REPLAY'
            : anim
              ? impact
                ? r.throw.hit.length === 10
                  ? 'STRIKE!'
                  : r.throw.hit.length === r.throw.pins.length
                    ? 'SPARE!'
                    : `${r.throw.hit.length} PINS DOWN`
                : `${r.names[player]} · Rolling…`
              : r.done
                ? 'GAME COMPLETE'
                : own
                  ? 'YOUR LANE. YOUR SHOT.'
                  : `${r.names[turn]} at the line`}
        </div>
        {error && (
          <p className="graphicsError" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="bowlingConsole">
        <div className="bowlScore">
          <span>
            {r.names[Math.max(0, r.i)]}
            <b>
              {r.scores[Math.max(0, r.i)]} <small>PTS</small>
            </b>
          </span>
          <div className="scoreA">
            {Array.from({ length: 10 }, (_, i) => {
              const f = r.frames[Math.max(0, r.i)][i] || []
              return (
                <span
                  key={i}
                  className={
                    i === r.frames[Math.max(0, r.i)].length - 1
                      ? 'currentFrame'
                      : ''
                  }
                >
                  <small>{i + 1}</small>
                  <b>
                    {f
                      .map((n, k) =>
                        n === 10
                          ? 'X'
                          : k && f[k - 1] !== 10 && f[k - 1] + n === 10
                            ? '/'
                            : n || '–',
                      )
                      .join(' ') || '·'}
                  </b>
                </span>
              )
            })}
          </div>
        </div>
        <div className="bowlAdjust">
          {['x', 'aim', 'hook'].map((k, j) => (
            <label key={k}>
              <span>
                {['Position', 'Aim', 'Spin'][j]}
                <b>
                  {Math.abs(v[k]) < 0.03
                    ? 'Centre'
                    : `${Math.abs(Math.round(v[k] * 100))}% ${v[k] < 0 ? 'L' : 'R'}`}
                </b>
              </span>
              <input
                aria-label={['Position', 'Aim', 'Spin'][j]}
                type="range"
                min="-1"
                max="1"
                step=".01"
                disabled={locked}
                value={v[k]}
                onChange={(e) => set({ ...v, [k]: +e.target.value })}
              />
            </label>
          ))}
          <label>
            <span>
              Power<b>{power}%</b>
            </span>
            <input
              aria-label="Power"
              type="range"
              min="20"
              max="100"
              step="1"
              value={power}
              disabled={locked}
              onChange={(e) => meter(+e.target.value)}
            />
          </label>
        </div>
        <div className="bowlRelease">
          <small>
            Follow the blue line. Adjust your angle and spin to find the pocket.
          </small>
          <button
            disabled={locked}
            className="gold"
            onClick={() => act('bowl', { ...v, power })}
          >
            Release ball <span>↗</span>
          </button>
          <button
            disabled={!r.throw || anim || replaying}
            onClick={() => {
              replayShot((n) => n + 1)
              setReplaying(true)
            }}
          >
            Replay
          </button>
          <button
            disabled={locked}
            onClick={() => {
              set({ x: 0, aim: 0, hook: 0 })
              meter(75)
            }}
          >
            Reset aim
          </button>
        </div>
      </div>
    </div>
  )
}
