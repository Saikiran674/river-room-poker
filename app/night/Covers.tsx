import { useEffect, useRef } from 'react'
const tones = {
  pool: '#168a93',
  blackjack: '#b22f52',
  chess: '#637dae',
  racing: '#c64985',
  snow: '#7fa6bd',
  snakes: '#209e7f',
  bowling: '#834ed7',
  tambola: '#d67834',
  ludo: '#397dc6',
  cricket: '#438d4e',
  poker: '#226859',
  teen: '#9463bb',
  rummy: '#bd6643',
  mafia: '#554b9c',
  draw: '#198d88',
  act: '#b1395c',
  quiz: '#a96d27',
  dare: '#895698',
  vote: '#367ea1',
  lie: '#45816d',
}
function cover(c, k, t) {
  const ink = tones[k] || '#446285'
  const box = (x, y, w, h, r, f) => {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fillStyle = f
    c.fill()
  }
  const dot = (x, y, r, f) => {
    c.beginPath()
    c.arc(x, y, r, 0, 7)
    c.fillStyle = f
    c.fill()
  }
  const text = (s, x, y, n, f, font = 'Georgia') => {
    c.fillStyle = f
    c.font = 'bold ' + n + 'px ' + font
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(s, x, y)
  }
  const grad = (x, y, a, b) => {
    const g = c.createLinearGradient(0, x, 0, y)
    g.addColorStop(0, a)
    g.addColorStop(1, b)
    return g
  }
  c.save()
  box(0, 0, 320, 145, 0, grad(0, 145, ink, '#0a1725'))
  c.translate(160, 74)
  c.rotate(0.15 * t)
  for (let j = 0; j < 28; j++) {
    c.rotate(Math.PI / 14)
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(200, 0)
    c.lineTo(200, 21)
    c.fillStyle = '#ffffff08'
    c.fill()
  }
  c.restore()
  for (let j = 0; j < 27; j++)
    dot((j * 79) % 320, (j * 31) % 145, 1 + Math.sin(j + t * 5), '#fff5')
  const ball = (x, y, r, f, n = '') => {
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.48, 0, x, y, r)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.25, f)
    g.addColorStop(0.68, f)
    g.addColorStop(1, '#080c21')
    dot(x + 3, y + 6, r, '#0004')
    dot(x, y, r, g)
    if (n) {
      dot(x + 2, y + 1, r * 0.49, '#ffffef')
      text(n, x + 2, y + 3, r * 0.75, '#101023')
    }
  }
  if (k === 'pool') {
    ball(204 + t * 26, 48 - t * 18, 31, '#ffb01e', '1')
    ball(242 + t * 45, 92, 26, '#cd214d', '3')
    ball(164 + t * 28, 86, 42, '#282435', '8')
    ball(69 + t * 48, 90, 27, '#fff5dd')
    box(-45 + t * 48, 86, 84, 7, 0, '#dc9261')
  } else if (['poker', 'teen', 'rummy', 'blackjack'].includes(k)) {
    const pack = { poker: 'TJQKA', teen: 'AAA', rummy: '789', blackjack: 'AJ' }[
      k
    ]
    ;[...pack].forEach((n, j) => {
      c.save()
      c.translate(160, 176)
      c.rotate((j - (pack.length - 1) / 2) * (0.32 + t * 0.095))
      c.translate(0, -t * 8)
      box(-33, -147, 72, 101, 8, '#0006')
      box(-36, -150, 72, 101, 8, grad(-150, -49, '#ffffef', '#e8cfae'))
      const suit = k === 'poker' ? '♠' : k === 'rummy' ? '♥' : '♥♣♦'[j],
        f = '♥♦'.includes(suit) ? '#c02039' : '#151329'
      text(n === 'T' ? '10' : n, -22, -132, 22, f)
      text(suit, 2, -94, 44, f)
      c.restore()
    })
    for (let j = 0; j < 4; j++) {
      dot(222, 119 - j * 5, 22, '#781631')
      dot(222, 116 - j * 5, 20, '#ee5349')
    }
    text('♣', 222, 104, 27, '#fff9cf')
  } else if (k === 'snow') {
    box(0,0,320,145,0,grad(0,145,'#83a8c4','#eef2ed'))
    for(let i=0;i<7;i++){const x=i*65-30;c.beginPath();c.moveTo(x-70,130);c.lineTo(x+15,18+(i%3)*11);c.lineTo(x+100,130);c.fillStyle=i%2?'#bbcdd8':'#dce5e8';c.fill();c.beginPath();c.moveTo(x+15,18+(i%3)*11);c.lineTo(x+100,130);c.lineTo(x+30,105);c.fillStyle='#9bafbc';c.fill()}
    c.beginPath();c.moveTo(0,70);c.quadraticCurveTo(100,125,320,110);c.lineTo(320,145);c.lineTo(0,145);c.fillStyle='#f4f6f0';c.fill()
    const x=160+Math.sin(t*2)*35,y=100-Math.abs(Math.sin(t*2))*8
    c.save();c.translate(x,y);c.rotate(Math.sin(t*2)*.2);box(-22,12,47,5,3,'#d56135');box(-10,-2,9,17,4,'#243a50');box(4,-2,9,17,4,'#243a50');box(-12,-29,26,31,7,'#eb713b');dot(0,-35,9,'#e1e7e8');box(-8,-37,16,5,2,'#1c354a');c.restore()
    text('SUMMIT RUN',245,25,12,'#254559','Arial')
  } else if (k === 'racing') {
    box(0,0,320,150,0,'#83b6b3')
    for(let j=0;j<6;j++){
      box(j*64-30,20+(j%2)*9,45,105,0,j%2?'#dfb389':'#7fa397')
      for(let y=40;y<100;y+=23)box(j*64-21,y,24,12,1,'#25504b')
    }
    box(0,110,320,40,0,'#405553')
    for(let j=0;j<7;j++)box(j*55-(t*80)%55,132,30,3,0,'#e3ce8d')
    c.translate(168+Math.sin(t*4)*10,95)
    c.rotate(Math.sin(t*4)*.035)
    box(-45,-47,90,21,12,'#fac64a')
    box(-41,-31,82,65,8,'#087b61')
    box(-39,-32,78,23,3,'#f5c544')
    box(-24,-28,48,16,3,'#23453e')
    box(-19,-25,38,10,2,'#89b4ad')
    box(-47,24,13,20,4,'#1b3330');box(34,24,13,20,4,'#1b3330')
    box(-34,6,10,17,2,'#e76743');box(24,6,10,17,2,'#e76743')
    box(-14,18,28,9,2,'#f9c445')
    for(let j=0;j<3;j++)box(-14,j*4,28,2,0,'#23453e')
  } else if (k === 'bowling') {
    for (let j = -2; j <= 2; j++) {
      c.save()
      c.translate(160 + j * 27, 105)
      c.rotate(t * (j || 1) * 0.8)
      c.fillStyle = '#fff6ee'
      c.beginPath()
      c.moveTo(-9, 0)
      c.bezierCurveTo(-24, -20, 0, -34, -8, -56)
      c.lineTo(8, -56)
      c.bezierCurveTo(0, -34, 24, -20, 9, 0)
      c.fill()
      dot(0, -57, 9, '#fff')
      box(-7, -43, 14, 7, 1, '#ff485b')
      c.restore()
    }
    ball(105 + 52 * t, 98 - 24 * t, 40 - 10 * t, '#4c46e0')
    for (let j = 0; j < 3; j++)
      dot(
        118 + 52 * t + 9 * Math.sin(2 * j),
        86 - 24 * t + 8 * Math.cos(2 * j),
        4,
        '#100c42',
      )
  } else if (k === 'tambola') {
    box(67, 28, 186, 90, 7, '#ffe4ad')
    for (let j = 0; j < 27; j++)
      text(
        String(1 + ((j * 7) % 90)),
        80 + (j % 9) * 20,
        47 + Math.floor(j / 9) * 27,
        13,
        '#462334',
      )
    ball(85 - t * 22, 91 - t * 30, 33, '#dc283d', '9')
    ball(220 + t * 31, 70 + t * 20, 37, '#ffc138', '7')
  } else if (k === 'chess') {
    for (let j = 0; j < 16; j++)
      box(
        32 + (j % 8) * 32,
        94 + (j >> 3) * 24,
        32,
        24,
        0,
        (j + (j >> 3)) % 2 ? '#423953' : '#d3ac7d',
      )
    text('♚', 198, 60, 108, '#111526', 'serif')
    text(
      '♞',
      115 + 62 * t,
      67 - 14 * Math.sin(Math.PI * t),
      108,
      '#fff5de',
      'serif',
    )
  } else if (k === 'snakes' || k === 'ludo') {
    for (let j = 0; j < 24; j++)
      box(
        76 + (j % 6) * 28,
        18 + Math.floor(j / 6) * 28,
        26,
        26,
        4,
        ['#fc6466', '#ffe087', '#58c7ce', '#70d589'][
          (j + Math.floor(j / 6)) % 4
        ],
      )
    if (k === 'snakes') {
      c.lineWidth = 11
      c.strokeStyle = '#134139'
      c.beginPath()
      c.moveTo(210, 115)
      c.bezierCurveTo(290, 35, 107, 107, 183, 39)
      c.stroke()
      dot(185, 38, 11, '#11362e')
      dot(188, 35, 3, 'white')
    }
    c.translate(120 + t * 24, 83 - t * 18)
    c.rotate(t * 3 - 0.25)
    box(-33, -31, 66, 70, 10, '#bd8764')
    box(-33, -33, 66, 66, 10, '#fffaed')
    for (let j = -1; j <= 1; j++) dot(j * 20, j * 20, 6, '#273451')
  } else if (k === 'cricket') {
    c.save()
    c.translate(191, 72)
    c.rotate(0.65 + t)
    box(-5, -91, 10, 59, 3, '#22efb1')
    box(-17, -38, 34, 110, 6, '#edb675')
    box(-13, -33, 26, 37, 3, '#19334b')
    text('C', 0, -14, 23, 'white')
    c.restore()
    ball(94 + t * 58, 87 - t * 55, 26, '#db2946')
  } else if (k === 'mafia') {
    dot(165, 74, 58, '#fee7bf')
    box(128, 43, 75, 79, 26, '#101328')
    box(91, 44, 150, 15, 6, '#1f1a39')
    box(121, 5, 90, 45, 13, '#171229')
    box(121, 32, 90, 11, 1, '#ba3357')
    for (let j of [-1, 1])
      dot(164 + j * 15 + 4 * Math.sin(7 * t), 74, 5, '#fec977')
    box(111, 106, 105, 45, 27, '#151426')
  } else if (k === 'quiz' || k === 'act') {
    c.save()
    c.translate(160, 70)
    c.rotate(-0.09)
    box(-73, -22, 146, 85, 6, '#171629')
    text(k === 'quiz' ? 'TRIVIA' : 'ACTION', 0, 28, 24, '#fff2bb')
    c.translate(-73, -22)
    c.rotate(-0.12 - 0.22 * t)
    box(0, -17, 146, 19, 2, '#eee2cf')
    for (let j = 0; j < 6; j++) box(j * 24 + 2, -17, 13, 19, 0, '#1b1929')
    c.restore()
  } else if (k === 'draw') {
    c.save()
    c.translate(155, 70)
    c.rotate(0.13)
    box(-75, -51, 150, 105, 7, '#ffefce')
    c.beginPath()
    c.moveTo(-50, 28)
    c.quadraticCurveTo(0, -70, 28 + t * 30, 14)
    c.strokeStyle = '#f86368'
    c.lineWidth = 8
    c.stroke()
    c.translate(28 + t * 30, 14)
    c.rotate(0.65)
    box(-9, -94, 18, 94, 3, '#ffb021')
    box(-9, -12, 18, 12, 3, '#262139')
    c.restore()
  } else {
    const glyph = {
      mafia: '🕵🏽',
      draw: '🎨',
      act: '🎭',
      quiz: '🎬',
      lie: '🤥',
      dare: '🔥',
      vote: '🏆',
    }[k]
    c.translate(160, 76)
    c.rotate(Math.sin(7 * t) * 0.22)
    text(glyph, 0, 0, 78 + t * 13, '#ffcc5c', 'sans-serif')
  }
}
export default function Cover({ mode }) {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current,
      b = canvas.closest('button') || canvas.parentElement,
      ctx = canvas.getContext('2d')
    let frame, visible = true
    const motion = matchMedia('(prefers-reduced-motion:reduce)')
    const draw = (t) => {
      ctx.setTransform(2, 0, 0, 2, 0, 0)
      cover(ctx, mode, t)
    }
    function stop() {
      cancelAnimationFrame(frame)
      draw(0)
    }
    function start() {
      if (motion.matches || document.hidden || !visible) return
      cancelAnimationFrame(frame)
      const s = performance.now()
      const animate = (now) => {
        draw((1 - Math.cos((now - s) / 360)) / 2)
        if (now - s < 2800) frame = requestAnimationFrame(animate)
        else stop()
      }
      frame = requestAnimationFrame(animate)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (!visible) stop()
    })
    observer.observe(canvas)
    const visibility = () => { if (document.hidden) stop() }
    document.addEventListener('visibilitychange', visibility)
    motion.addEventListener('change', stop)
    draw(0)
    const handlers = {
      mouseenter: start,
      mouseleave: stop,
      focus: start,
      blur: stop,
    }
    for (const [k, fn] of Object.entries(handlers)) b.addEventListener(k, fn)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      document.removeEventListener('visibilitychange', visibility)
      motion.removeEventListener('change', stop)
      for (const [k, fn] of Object.entries(handlers))
        b.removeEventListener(k, fn)
    }
  }, [mode])
  return <canvas ref={ref} width="640" height="290" aria-hidden="true" />
}
