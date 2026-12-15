import { useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { bend, step, lengthM, gate } from './drive.mjs'
const lanes = ['#ff495b', '#39ddff', '#fbd367', '#b987f7', '#f08446', '#39eb99']
function car(ctx, x, y, w, color) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(w / 100, w / 100)
  function box(x, y, w, h, c, r = 3) {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fill()
  }
  box(-55, -8, 110, 12, '#17083188', 6)
  for (const a of [-48, 30]) box(a, -24, 18, 24, '#130e24')
  box(-37, -47, 74, 28, color, 13)
  box(-32, -44, 64, 22, '#132345', 10)
  box(-49, -30, 98, 24, color, 6)
  box(-43, -25, 86, 14, '#251731')
  box(-40, -23, 25, 6, '#ff344f')
  box(15, -23, 25, 6, '#ff344f')
  box(-10, -19, 20, 8, '#fff5ba')
  box(-46, -34, 92, 4, '#211629')
  box(-47, -31, 94, 2, '#fff9')
  ctx.restore()
}
function paint(ctx, c, r, age) {
  const W = 900,
    H = 480,
    h = 174
  const grad = ctx.createLinearGradient(0, 0, 0, H)
  ;['#2e2065', '#f24f83', '#ffb16a', '#265b97', '#1e0d3c'].forEach((v, j) =>
    grad.addColorStop([0, 0.23, 0.36, 0.37, 1][j], v),
  )
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#ffe69c'
  ctx.beginPath()
  ctx.arc(618, 129, 75, 0, 7)
  ctx.fill()
  for (let y = 108; y < h; y += 11) {
    ctx.fillStyle = '#ff8d71'
    ctx.fillRect(540, y, 160, 3)
  }
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = '#271b50'
    const x = i * 21
    ctx.fillRect(x, h - 6, 22, 7)
    if (x > 470 && x < 754) continue
    const top = 60 + Math.sin(i * 17) * 38 + x * 0.055
    ctx.fillRect(x, top, 20, h - top)
    ctx.fillStyle = '#ffa88a'
    for (let y = top + 9; y < h; y += 14) ctx.fillRect(x + 4, y, 4, 3)
  }
  const project = (z) => {
    const scale = 10 / (10 + z),
      w = 360 * scale
    return [
      450 - c.x * w + Math.min(1, (z * z) / 4300) * bend(c.d + z * 0.46) * 245,
      h + scale * 268,
      w,
    ]
  }
  const quad = (a, b, l, u, color) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(a[0] + a[2] * l, a[1])
    ctx.lineTo(a[0] + a[2] * u, a[1])
    ctx.lineTo(b[0] + b[2] * u, b[1])
    ctx.lineTo(b[0] + b[2] * l, b[1])
    ctx.fill()
  }
  for (let j = 139; j >= -3; j--) {
    const z = j - (c.d % 1),
      a = project(z),
      b = project(z + 1.02),
      stripe = Math.floor((c.d + z) / 5) % 2
    quad(a, b, -1.16, 1.16, stripe ? '#fc447e' : '#ffebd1')
    quad(a, b, -1, 1, stripe ? '#343052' : '#312d50')
    for (const x of [-0.94, 0.94, ...(stripe ? [-0.31, 0.31] : [])])
      quad(a, b, x - 0.009, x + 0.009, '#ded9fa')
    if (Math.round(z + c.d) % 13 === 0)
      for (const side of [-1, 1]) {
        const X = a[0] + side * a[2] * 1.35,
          Y = a[1],
          w = a[2]
        ctx.fillStyle = '#180f38'
        ctx.fillRect(X - w * 0.024, Y - w, w * 0.048, w)
        ctx.fillStyle = '#60faff'
        ctx.fillRect(X - w * 0.027, Y - w, w * 0.054, w * 0.45)
      }
  }
  for (let k = 29; k >= 0; k--) {
    const o = gate(k, r.seed),
      z = o.d - c.d
    if (z < 0 || z > 138) continue
    const [x, y, w] = project(z),
      X = x + w * o.x
    if (o.turbo) {
      ctx.strokeStyle = '#61ffe5'
      ctx.lineWidth = w * 0.044
      for (let i = 0; i < 3; i++) {
        ctx.beginPath()
        ctx.moveTo(X - w * 0.2, y - i * w * 0.08)
        ctx.lineTo(X, y - w * (0.07 + i * 0.08))
        ctx.lineTo(X + w * 0.2, y - i * w * 0.08)
        ctx.stroke()
      }
    } else car(ctx, X, y, w * 0.33, '#f7ad41')
  }
  if (lengthM - c.d < 130 && c.d < lengthM) {
    let [x, y, w] = project(lengthM - c.d)
    for (let j = 0; j < 20; j++) {
      ctx.fillStyle = j % 2 ? 'white' : 'black'
      ctx.fillRect(x - w + (j * w) / 10, y, w / 10, 14)
    }
  }
  for (const [j, other] of r.cars.entries()) {
    if (j === r.i || other.d >= lengthM || !other.t) continue
    const gap =
      other.d +
      Math.max(0, Math.min(1.3, age / 1000 - other.t / 20)) * other.v -
      c.d
    if (gap < 0 || gap > 115) continue
    const [x, y, w] = project(gap)
    ctx.globalAlpha = 0.62
    car(ctx, x + w * other.x, y, w * 0.35, lanes[j])
    ctx.globalAlpha = 1
    ctx.textAlign = 'center'
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 16px Arial'
    ctx.fillText(r.names[j], x + w * other.x, y - w * 0.19 - 8)
  }
  car(ctx, 450, 446, 138, lanes[r.i] || lanes[0])
  if (c.hit) {
    ctx.fillStyle = '#ff354443'
    ctx.fillRect(0, 0, W, H)
  }
  const text = (s, x, y, size = 24, color = '#fff') => {
    ctx.fillStyle = color
    ctx.font = 'italic bold ' + size + 'px Arial'
    ctx.textAlign = 'center'
    ctx.fillText(s, x, y)
  }
  text(Math.round(c.v * 3.6) + ' km/h', 100, 48, 28)
  text(Math.min(lengthM, Math.floor(c.d)) + ' / 2200 m', 780, 48)
  text((c.t / 20).toFixed(2) + ' / 90 s', 450, 48)
  ctx.fillStyle = '#302850'
  ctx.fillRect(100, 66, 700, 6)
  r.cars.forEach((other, j) => {
    ctx.fillStyle = lanes[j]
    ctx.fillRect(100 + (700 * (j === r.i ? c : other).d) / lengthM, 61, 13, 16)
  })
  const label = r.done
    ? 'FINISH'
    : c.d >= lengthM
      ? 'Across the line!'
      : age < 0
        ? Math.ceil(-age / 1000)
        : age < 900
          ? 'GO!'
          : c.hit
            ? 'Traffic!'
            : Math.abs(c.x) > 1
              ? 'Off road'
              : c.boost
                ? 'BOOST'
                : ''
  if (label) {
    ctx.shadowBlur = 14
    ctx.shadowColor = '#170b44'
    text(label, 450, 230, 56, '#fcffcf')
    ctx.shadowBlur = 0
  }
}
export default function Drive({ r, act, busy }) {
  const ref = useRef(null),
    live = useRef(null),
    keys = useRef(new Set())
  live.current = { r, act, busy }
  const seat = Math.max(0, r.i)
  useEffect(() => {
    const ctx = ref.current.getContext('2d'),
      held = keys.current
    let c = { ...r.cars[seat] },
      start = performance.now() - r.raceAge,
      base = c.t,
      inputs = '',
      last = 0,
      raf
    function key(e) {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return
      if (
        ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'Space'].includes(e.code)
      ) {
        e.preventDefault()
        if (e.type === 'keyup') held.delete(e.code)
        else held.add(e.code)
      }
    }
    const reset = () => held.clear()
    function loop(t) {
      const { r, act, busy } = live.current,
        age = t - start,
        server = r.cars[seat]
      if (server.t > c.t || r.done) {
        c = { ...server }
        base = c.t
        inputs = ''
      }
      if (!r.done && r.i >= 0) {
        const ctrl =
          1 +
          Number(held.has('ArrowRight') || held.has('KeyD')) -
          Number(held.has('ArrowLeft') || held.has('KeyA')) +
          (held.has('Space') ? 4 : 0)
        while (c.t < Math.min(1800, Math.floor(age / 50)) && c.d < lengthM) {
          step(c, ctrl, r.seed)
          inputs += ctrl
        }
        if (
          !busy &&
          server.t < c.t &&
          t - last > (c.d >= lengthM ? 350 : 950)
        ) {
          last = t
          act('drive', { at: server.t, keys: inputs.slice(server.t - base) })
        }
      }
      paint(ctx, c, r, age)
      if (!r.done) raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('blur', reset)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('blur', reset)
    }
  }, [r.id])
  return (
    <div className="driveA">
      <canvas ref={ref} width="900" height="480" aria-label="Coastal sprint" />
      <div>
        {['ArrowLeft', 'Space', 'ArrowRight'].map((k, j) => (
          <button
            key={k}
            aria-label={['Left', 'Brake', 'Right'][j]}
            disabled={r.done || r.i < 0}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              keys.current.add(k)
            }}
            onLostPointerCapture={() => keys.current.delete(k)}
          >
            {[<ArrowLeft />, 'Brake', <ArrowRight />][j]}
          </button>
        ))}
      </div>
      <small>
        ← → steer · Space brakes · Mint boosts · Dodge orange cars · Rivals are
        ghosts
      </small>
      <div>
        {r.cars.map((c, j) => (
          <strong key={j} style={{ color: lanes[j] }}>
            {r.names[j]} ·{' '}
            {c.d >= lengthM
              ? (c.t / 20).toFixed(2) + 's'
              : Math.floor(c.d) + ' m'}
          </strong>
        ))}
      </div>
    </div>
  )
}
