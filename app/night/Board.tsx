import { useState, useRef } from 'react'
import { safe, square } from './board.mjs'
const rotate = ([x, y], n) => (n ? rotate([14 - y, x], n - 1) : [x, y])
const colors = ['#e35d55', '#17956c', '#dfa02d', '#3575ca']
const track = colors.flatMap((_, i) =>
  [
    [1, 6],
    [2, 6],
    [3, 6],
    [4, 6],
    [5, 6],
    [6, 5],
    [6, 4],
    [6, 3],
    [6, 2],
    [6, 1],
    [6, 0],
    [7, 0],
    [8, 0],
  ].map((p) => rotate(p, i)),
)
export function Ludo({ r, act }) {
  const my = r.turn === r.i && !r.done
  const pawns = r.pawns.flatMap((pieces, i) =>
    pieces.map((n, k) => {
      const c = r.colors[i]
      const [x, y] =
        n < 0
          ? rotate([1.5 + 2 * (k % 2), 1.5 + 2 * Math.floor(k / 2)], c)
          : n < 51
            ? track[square(r, i, n)]
            : rotate([n - 50, 7], c)
      return { x, y, i, k, c }
    }),
  )
  return (
    <div className="ludoN">
      <svg viewBox="0 0 15 15" aria-label="Ludo board">
        <rect width="15" height="15" fill="#ffefd1" />
        {colors.map((color, c) => (
          <g key={c} transform={'rotate(' + 90 * c + ' 7.5 7.5)'} fill={color}>
            <rect width="6" height="6" />
            <rect
              x=".8"
              y=".8"
              width="4.4"
              height="4.4"
              rx=".6"
              fill="#fffaeb"
            />
            <path d="M6 6L7.5 7.5L6 9Z" />
            {[1, 2, 3, 4, 5].map((x) => (
              <rect
                key={x}
                x={x}
                y={7}
                width="1"
                height="1"
                stroke="#fff"
                strokeWidth=".04"
              />
            ))}
          </g>
        ))}
        {track.map(([x, y], j) => (
          <g key={j}>
            <rect
              x={x}
              y={y}
              width="1"
              height="1"
              stroke="#c9b697"
              strokeWidth=".03"
              fill={j % 13 === 0 ? colors[j / 13] : '#fffaeb'}
            />
            {safe.includes(j) && (
              <text
                x={x + 0.5}
                y={y + 0.75}
                fontSize=".7"
                textAnchor="middle"
                fill="#473d36"
              >
                ★
              </text>
            )}
          </g>
        ))}
        {pawns.map(({ x, y, i, k, c }, j) => {
          const stack = pawns.filter((p) => x === p.x && y === p.y),
            n = stack.indexOf(pawns[j])
          const active = my && i === r.i && r.legal?.includes(k)
          return (
            <g
              key={j}
              transform={
                'translate(' +
                (x + 0.5 + (n - (stack.length - 1) / 2) * 0.2) +
                ' ' +
                (y + 0.5) +
                ')'
              }
              style={{ cursor: active ? 'pointer' : 'default' }}
              onClick={() => active && act('move', k)}
            >
              <circle
                r=".45"
                fill={colors[c]}
                stroke={active ? '#ffe100' : '#332823'}
                strokeWidth={active ? '.13' : '.055'}
              />
              <text
                textAnchor="middle"
                y=".19"
                fontSize=".55"
                fontWeight="bold"
                fill="white"
              >
                {k + 1}
              </text>
            </g>
          )
        })}
      </svg>
      <div>
        {r.names.map((name, i) => (
          <p key={name}>
            <b style={{ color: colors[r.colors[i]] }}>●</b> {name} ·{' '}
            {r.pawns[i].filter((x) => x === 56).length}/4
          </p>
        ))}
        <div style={{ fontSize: 58 }}>{'⚀⚁⚂⚃⚄⚅'[(r.last || 1) - 1]}</div>
        {my &&
          (!r.die ? (
            <button className="gold" onClick={() => act('roll')}>
              Roll dice
            </button>
          ) : (
            <div className="rowN">
              {r.legal.map((k) => (
                <button key={k} onClick={() => act('move', k)}>
                  Pawn {k + 1}
                </button>
              ))}
            </div>
          ))}
      </div>
    </div>
  )
}
export function Sketch({ r, act }) {
  const [draft, set] = useState([]),
    line = useRef([])
  const draw = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    const at = (n, max) => Math.min(max, Math.max(0, Math.round(n)))
    line.current.push(
      at(((e.clientX - box.left) * 600) / box.width, 600),
      at(((e.clientY - box.top) * 300) / box.height, 300),
    )
    set([...line.current])
  }
  const mine = r.i === r.turn && !r.done
  return (
    <>
      <svg
        className="sketchN"
        viewBox="0 0 600 300"
        onPointerDown={(e) => {
          if (!mine) return
          e.currentTarget.setPointerCapture(e.pointerId)
          line.current = []
          draw(e)
        }}
        onPointerMove={(e) => {
          if (mine && line.current.length && line.current.length < 600) draw(e)
        }}
        onPointerUp={() => {
          if (line.current.length >= 4) act('stroke', line.current)
          line.current = []
          set([])
        }}
        onPointerCancel={() => {
          line.current = []
          set([])
        }}
      >
        {[...r.strokes, draft].map((v, i) => (
          <polyline
            key={i}
            points={v.join(' ')}
            stroke="#162f31"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
        ))}
      </svg>
      {mine && <button onClick={() => act('clear')}>Clear</button>}
    </>
  )
}
