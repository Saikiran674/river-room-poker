import { output } from '../audio-mix'
let ctx: AudioContext | undefined
function hit(freq, end, long, level, type: OscillatorType = 'triangle', wait = 0) {
  if (!ctx) return
  const o = ctx.createOscillator(),
    v = ctx.createGain(),
    t = ctx.currentTime + wait
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  o.frequency.exponentialRampToValueAtTime(end, t + long)
  v.gain.setValueAtTime(level, t)
  v.gain.exponentialRampToValueAtTime(0.0001, t + long)
  o.connect(v)
  v.connect(output(ctx!))
  o.start(t)
  o.stop(t + long)
}
// Small synthesised effects. Browsers keep these silent until the player has tapped something.
export function play(name) {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') ctx.resume()
    if (name === 'dice') for (let k = 0; k < 7; k++) hit(900 - k * 60, 260, 0.05, 0.07, 'square', k * 0.09 + (k % 2) * 0.03)
    if (name === 'stamp') {
      hit(170, 48, 0.2, 0.4)
      hit(700, 120, 0.05, 0.12, 'square')
    }
    if (name === 'coin') for (let k = 0; k < 3; k++) hit(1500 + k * 420, 1450 + k * 420, 0.16, 0.05, 'sine', k * 0.08)
    if (name === 'jail') for (let k = 0; k < 2; k++) hit(240, 90, 0.4, 0.14, 'sawtooth', k * 0.22)
    if (name === 'note') for (let k = 0; k < 3; k++) hit(520 * 1.25 ** k, 520 * 1.25 ** k, 0.22, 0.08, 'triangle', k * 0.1)
  } catch {}
}
