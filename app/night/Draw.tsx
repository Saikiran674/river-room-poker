import { useState, useRef, useEffect } from 'react'
import './draw.css'
const colors = [
  '#183d38',
  '#ec644b',
  '#e4ae35',
  '#299a83',
  '#447acc',
  '#9e65b9',
  '#fffbec',
]
export function Sketch({ r, act }) {
  const mine = r.i === r.turn && !r.done
  const [draft, setDraft] = useState([]),
    [color, setColor] = useState(colors[0]),
    [width, setWidth] = useState(6),
    [pending, setPending] = useState(0),
    [expanded, expand] = useState(false),
    [guess, setGuess] = useState('')
  const board = useRef(null),
    line = useRef([]),
    pointer = useRef(null),
    chain = useRef(Promise.resolve()),
    live = useRef({ r, act })
  live.current = { r, act }
  useEffect(() => {
    const el = board.current
    const stop = (e) => {
      if (mine && e.cancelable) e.preventDefault()
    }
    el?.addEventListener('touchmove', stop, { passive: false })
    return () => el?.removeEventListener('touchmove', stop)
  }, [mine])
  useEffect(() => {
    if (!expanded) return
    const prior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const esc = (e) => {
      if (e.key === 'Escape') expand(false)
    }
    window.addEventListener('keydown', esc)
    return () => {
      document.body.style.overflow = prior
      window.removeEventListener('keydown', esc)
    }
  }, [expanded])
  const point = (e) => {
    const rect = board.current.getBoundingClientRect()
    const x = Math.max(
      0,
      Math.min(600, Math.round(((e.clientX - rect.left) * 600) / rect.width)),
    )
    const y = Math.max(
      0,
      Math.min(300, Math.round(((e.clientY - rect.top) * 300) / rect.height)),
    )
    const v = line.current
    if (v.length && Math.hypot(x - v.at(-2), y - v.at(-1)) < 1.5) return
    if (v.length >= 590)
      line.current = v.filter((_, i) => Math.floor(i / 2) % 2 === 0)
    line.current.push(x, y)
    setDraft([...line.current])
  }
  const finish = (e) => {
    if (pointer.current !== e.pointerId) return
    e.preventDefault()
    point(e)
    let value = [...line.current]
    if (value.length === 2) value = [...value, ...value]
    line.current = []
    pointer.current = null
    if (value.length < 4) {
      setDraft([])
      return
    }
    const round = r.id,
      epoch = r.boardEpoch || 0,
      strokeColor = color,
      strokeWidth = width
    setPending((n) => n + 1)
    chain.current = chain.current
      .catch(() => {})
      .then(async () => {
        if (live.current.r.id === round)
          await live.current.act('stroke', value, {
            color: strokeColor,
            width: strokeWidth,
            epoch,
          })
      })
      .finally(() => {
        setPending((n) => n - 1)
        if (pointer.current === null) setDraft([])
      })
  }
  return (
    <div className={'drawStudio ' + (expanded ? 'drawExpanded' : '')}>
      <div className="drawHeader">
        <div>
          <small>
            {r.done
              ? 'ROUND COMPLETE'
              : mine
                ? 'YOUR SECRET WORD'
                : r.contentSource === 'AI'
                  ? 'FRESH AI CHALLENGE'
                  : 'DRAW & GUESS'}
          </small>
          <h3>{r.done || mine ? r.clue : r.names[r.turn] + ' is drawing'}</h3>
        </div>
        <button
          onClick={() => expand(!expanded)}
          aria-label={expanded ? 'Close large canvas' : 'Enlarge canvas'}
        >
          {expanded ? '✕ Close' : '⛶ Expand'}
        </button>
      </div>
      {mine && (
        <div className="drawTools" aria-label="Drawing tools">
          <div className="drawColors">
            {colors.map((c, i) => (
              <button
                key={c}
                type="button"
                aria-label={
                  ['Ink', 'Coral', 'Gold', 'Green', 'Blue', 'Purple', 'Eraser'][
                    i
                  ]
                }
                aria-pressed={color === c}
                style={{ background: c }}
                onClick={() => setColor(c)}
              >
                {i === 6 ? '⌫' : ''}
              </button>
            ))}
          </div>
          <div className="drawBrushes">
            {[3, 6, 11].map((w) => (
              <button
                key={w}
                aria-label={'Brush ' + w}
                aria-pressed={width === w}
                onClick={() => setWidth(w)}
              >
                <i style={{ width: w, height: w }} />
              </button>
            ))}
          </div>
          <button
            disabled={pending > 0 || !r.strokes.length}
            onClick={() => act('undo')}
          >
            ↶ Undo
          </button>
          <button
            disabled={pending > 0 || !r.strokes.length}
            onClick={() => {
              if (confirm('Clear this drawing?')) act('clear')
            }}
          >
            Clear
          </button>
        </div>
      )}
      <div className="drawPaper" ref={board}>
        <svg
          role="img"
          aria-label={
            mine
              ? 'Drawing canvas. Drag to draw.'
              : 'Guess the object in the drawing'
          }
          viewBox="0 0 600 300"
          preserveAspectRatio="none"
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            if (!mine || pointer.current !== null || e.button !== 0) return
            e.preventDefault()
            pointer.current = e.pointerId
            e.currentTarget.setPointerCapture(e.pointerId)
            line.current = []
            point(e)
          }}
          onPointerMove={(e) => {
            if (mine && pointer.current === e.pointerId) {
              e.preventDefault()
              point(e)
            }
          }}
          onPointerUp={finish}
          onPointerCancel={(e) => {
            if (pointer.current === e.pointerId) {
              pointer.current = null
              line.current = []
              setDraft([])
            }
          }}
        >
          {r.strokes.map((v, i) => (
            <polyline
              key={i}
              points={v.join(' ')}
              stroke={r.inks?.[i]?.color || colors[0]}
              strokeWidth={r.inks?.[i]?.width || 3}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          {draft.length > 0 && (
            <polyline
              points={draft.join(' ')}
              stroke={color}
              strokeWidth={width}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
        {!r.strokes.length && !draft.length && (
          <div className="canvasHint">
            {mine ? 'Make your first mark' : 'Waiting for the first stroke…'}
            <small>
              {mine
                ? 'Draw with your finger, stylus or mouse'
                : 'Watch the sketch take shape'}
            </small>
          </div>
        )}
      </div>
      <div className="drawFooter">
        <span>
          {pending
            ? 'Saving strokes…'
            : mine
              ? 'Draw freely. Keep the word a secret.'
              : r.done
                ? 'Ready for another sketch?'
                : 'One sketch. What could it be?'}
        </span>
        {!r.done && mine && (
          <button disabled={pending > 0} onClick={() => act('pass')}>
            Skip word
          </button>
        )}
        {!r.done && r.practiceClue && (
          <button onClick={() => act('reveal')}>Reveal answer</button>
        )}
      </div>
      {!r.done && !mine && r.i >= 0 && (
        <form
          className="drawGuess"
          onSubmit={(e) => {
            e.preventDefault()
            if (guess.trim()) {
              act('guess', guess.trim())
              setGuess('')
            }
          }}
        >
          <input
            aria-label="Your guess"
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            placeholder="I think it’s…"
            maxLength={60}
            required
            autoComplete="off"
            enterKeyHint="send"
          />
          <button className="gold">Guess →</button>
        </form>
      )}
    </div>
  )
}
