import { W, H, R, pockets, group, cleared } from './pool.mjs'
export const colors = [
  '#fffdf2',
  '#ffbe10',
  '#1552da',
  '#e32a27',
  '#843dc6',
  '#ff7012',
  '#07814d',
  '#942235',
  '#131722',
]
const pad = 48,
  tw = W + pad * 2,
  th = H + pad * 2
function circle(c, x, y, r, color) {
  c.beginPath()
  c.arc(x, y, r, 0, 2 * Math.PI)
  if (color) {
    c.fillStyle = color
    c.fill()
  }
}
function line(c, x, y, u, v, color, width = 1) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(u, v)
  c.stroke()
}
function gradient(g, ...stops) {
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s))
  return g
}
function table(c, portrait) {
  const slab = (p, r, ...stops) => {
    c.fillStyle = gradient(c.createLinearGradient(0, -p, 0, H + p), ...stops)
    c.beginPath()
    c.roundRect(-p, -p, W + p * 2, H + p * 2, r)
    c.fill()
  }
  slab(48, 50, '#180f0a', '#070505')
  slab(45, 47, '#ffe5a8', '#836338', '#dcb375')
  slab(42, 44, '#804023', '#331811', '#613322', '#2d1512')
  c.save()
  c.beginPath()
  c.roundRect(-42, -42, W + 84, H + 84, 44)
  c.clip()
  for (let j = -42; j < H + 43; j += 2)
    line(c, -42, j, W + 42, j + 3, j % 6 ? '#ffbf7b0c' : '#13000023')
  c.restore()
  slab(22, 27, '#2b140c', '#d2a267', '#412718')
  slab(19, 25, '#074f6b', '#027697', '#03475e')
  for (let i = 1; i < 8; i++) {
    const x = (W * i) / 8
    if (i !== 4) for (const y of [-32, H + 32]) diamond(c, x, y)
    if (i < 4) for (const x of [-32, W + 32]) diamond(c, x, (H * i) / 4)
  }
  c.fillStyle = gradient(
    c.createRadialGradient(460, 190, 12, 450, 225, 530),
    '#159cb3',
    '#087f99',
    '#05536c',
  )
  c.fillRect(0, 0, W, H)
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 83000; i++) {
    c.fillStyle = i % 2 ? '#fff1' : '#00152914'
    c.fillRect(rnd() * W, rnd() * H, 1, 0.8)
  }
  for (const [x, y, rot, len] of [
    [0, 0, 0, 450],
    [450, 0, 0, 450],
    [900, 0, Math.PI / 2, 450],
    [900, 450, Math.PI, 450],
    [450, 450, Math.PI, 450],
    [0, 450, -Math.PI / 2, 450],
  ]) {
    c.save()
    c.translate(x, y)
    c.rotate(rot)
    c.beginPath()
    c.moveTo(29, 0)
    c.lineTo(len - 29, 0)
    c.lineTo(len - 17, -18)
    c.lineTo(17, -18)
    c.closePath()
    c.fillStyle = gradient(
      c.createLinearGradient(0, -18, 0, 0),
      '#0e4054',
      '#1889a0',
      '#0c637b',
    )
    c.shadowColor = '#001723bb'
    c.shadowBlur = 9
    c.fill()
    c.shadowBlur = 0
    line(c, 29, -1, len - 29, -1, '#56c9cd99', 2)
    c.restore()
  }
  for (const [x, y] of pockets) {
    const mid = x === 450
    circle(
      c,
      x,
      y,
      mid ? 28 : 36,
      gradient(
        c.createLinearGradient(x, y - 30, x, y + 30),
        '#151415',
        '#503524',
        '#c08e55',
      ),
    )
    circle(c, x, y, mid ? 25 : 32, '#161219')
    circle(
      c,
      x,
      y,
      mid ? 22 : 29,
      gradient(
        c.createRadialGradient(x, y - 7, 5, x, y, 31),
        '#000',
        '#060910',
        '#30333c',
      ),
    )
  }
  line(c, 225, 0, 225, H, '#efffff38')
  for (const x of [225, 675]) circle(c, x, 225, 3, '#e5ffff66')
  c.save()
  c.translate(450, 310)
  if (portrait) c.rotate(-Math.PI / 2)
  c.textAlign = 'center'
  c.fillStyle = '#ddffff24'
  c.font = 'italic bold 28px Georgia'
  c.fillText('Chips With Chai', 0, 0)
  c.font = 'bold 10px Arial'
  c.fillText('B I L L I A R D S', 0, 20)
  c.restore()
}
function diamond(c, x, y) {
  c.save()
  c.translate(x, y)
  c.rotate(Math.PI / 4)
  c.fillStyle = '#ffeecc'
  c.fillRect(-3, -3, 6, 6)
  c.restore()
}
function ball(c, { x, y, n }, portrait) {
  c.save()
  c.translate(x, y)
  if (portrait) c.rotate(-Math.PI / 2)
  c.shadowColor = '#001321cc'
  c.shadowBlur = 7
  c.shadowOffsetY = 5
  circle(c, 0, 0, R, colors[n > 8 ? 0 : n])
  c.shadowColor = 'transparent'
  c.clip()
  if (n > 8) {
    c.fillStyle = colors[n - 8]
    c.fillRect(-R, -9, 28, 18)
  }
  if (n) {
    circle(c, 0, 0, 7.6, '#fffbed')
    c.font = '900 ' + (n >= 10 ? 10 : 12) + 'px Arial'
    c.textAlign = 'center'
    c.fillStyle = '#10111b'
    c.fillText(String(n), 0, 4)
  }
  circle(
    c,
    0,
    0,
    R,
    gradient(
      c.createRadialGradient(-4, -5, 0, -3, -4, 19),
      '#ffffff26',
      '#ffffff00',
      '#00112922',
      '#040b2199',
    ),
  )
  c.beginPath()
  c.ellipse(-5, -9, 5, 2, -0.4, 0, 2 * Math.PI)
  c.fillStyle = '#ffffffad'
  c.fill()
  c.restore()
}
function guide(c, balls, angle, power, side, spin) {
  const { x, y } = balls[0],
    u = Math.cos(angle),
    v = Math.sin(angle)
  let d = Math.min(
      u ? (u > 0 ? W - R - x : R - x) / u : Infinity,
      v ? (v > 0 ? H - R - y : R - y) / v : Infinity,
    ),
    hit
  for (const b of balls) {
    if (!b?.n) continue
    const a = b.x - x,
      f = b.y - y,
      t = a * u + f * v,
      disc = 4 * R * R - (a * v - f * u) ** 2
    if (t <= 0 || disc < 0) continue
    const reach = Math.max(0, t - Math.sqrt(disc))
    if (reach < d) {
      d = reach
      hit = b
    }
  }
  const gx = x + d * u,
    gy = y + d * v
  c.save()
  c.beginPath()
  c.rect(0, 0, W, H)
  c.clip()
  c.setLineDash([6, 6])
  line(c, x, y, gx, gy, '#fffbe7d9', 2)
  c.setLineDash([])
  const wrong =
    hit &&
    (cleared(balls, side)
      ? hit.n !== 8
      : side
        ? group(hit.n) !== side
        : hit.n === 8)
  const ink = wrong ? '#ff8a76' : '#ffe09c'
  circle(c, gx, gy, R, '#ffffff29')
  c.strokeStyle = ink
  c.stroke()
  if (hit) {
    const nx = (hit.x - gx) / 28,
      ny = (hit.y - gy) / 28,
      dot = (nx * u + ny * v) * (1 - 0.43 * (spin?.y || 0))
    line(c, hit.x, hit.y, hit.x + nx * 103, hit.y + ny * 103, ink, 2.6)
    line(
      c,
      gx,
      gy,
      gx + (u - dot * nx) * 92,
      gy + (v - dot * ny) * 92,
      '#edffffba',
      2,
    )
  } else
    line(
      c,
      gx,
      gy,
      gx + (gx < 15 || gx > W - 15 ? -u : u) * 70,
      gy + (gy < 15 || gy > H - 15 ? -v : v) * 70,
      '#fff8',
      2,
    )
  c.restore()
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.translate(-21 - power * 0.34, 0)
  c.fillStyle = gradient(
    c.createLinearGradient(0, -6, 0, 6),
    '#69391b',
    '#ffeab0',
    '#e9b773',
    '#63300e',
  )
  c.shadowColor = '#0009'
  c.shadowBlur = 8
  c.shadowOffsetY = 5
  c.beginPath()
  c.moveTo(0, -3.5)
  c.lineTo(-490, -9)
  c.lineTo(-490, 9)
  c.lineTo(0, 3.5)
  c.fill()
  c.shadowBlur = c.shadowOffsetY = 0
  for (const [x, w, h, color] of [
    [-5, 5, 4, '#20425b'],
    [-19, 14, 4, '#fff5dd'],
    [-440, 297, 6, '#311c19'],
    [-150, 4, 6, '#f6bf6b'],
    [-158, 3, 6, '#f6bf6b'],
    [-172, 9, 6, '#be8540'],
  ]) {
    c.fillStyle = color
    c.fillRect(x, -h, w, h * 2)
  }
  c.restore()
}
export function render(
  canvas,
  balls,
  { angle, power, aim, spin, side, call, selecting, hand, portrait },
) {
  const c = canvas.getContext('2d')
  const width = portrait ? th : tw,
    height = portrait ? tw : th
  if (canvas.width !== width * 2) {
    canvas.width = width * 2
    canvas.height = height * 2
  }
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.clearRect(0, 0, width, height)
  if (portrait) {
    c.translate(th, 0)
    c.rotate(Math.PI / 2)
  }
  c.translate(pad, pad)
  if (!canvas.base || canvas.vertical !== portrait) {
    canvas.vertical = portrait
    const base = document.createElement('canvas')
    base.width = tw * 2
    base.height = th * 2
    const ctx = base.getContext('2d')
    ctx.scale(2, 2)
    ctx.translate(pad, pad)
    table(ctx, portrait)
    canvas.base = base
  }
  c.drawImage(canvas.base, -pad, -pad, tw, th)
  if (selecting)
    pockets.forEach(([x, y], i) => {
      circle(c, x, y, 25, i === call ? '#ffce76' : '#ffeabc22')
      c.strokeStyle = '#ffd783'
      c.lineWidth = 3
      c.stroke()
    })
  if (hand) {
    circle(c, balls[0].x, balls[0].y, 22)
    c.strokeStyle = '#ffe395'
    c.lineWidth = 3
    c.stroke()
  }
  if (aim) guide(c, balls, angle, power, side, spin)
  for (const b of balls) if (b) ball(c, b, portrait)
}
export function point(canvas, e, portrait) {
  const rect = canvas.getBoundingClientRect()
  const u = (e.clientX - rect.left) / rect.width,
    v = (e.clientY - rect.top) / rect.height
  return portrait
    ? [v * tw - pad, (1 - u) * th - pad]
    : [u * tw - pad, v * th - pad]
}
