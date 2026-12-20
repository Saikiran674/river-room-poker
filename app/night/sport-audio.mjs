import {output} from '../audio-mix.ts'
// Procedural effects only. No downloads, and no audio before a user gesture.
export function sportAudio() {
  let ctx, engine, volume
  function unlock() {
    try {
      ctx ??= new AudioContext()
      if (ctx.state === 'suspended') ctx.resume()
    } catch {}
  }
  function tone(freq, end, duration, level = 0.05, type = 'triangle') {
    if (ctx?.state !== 'running') return
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      t = ctx.currentTime
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    o.frequency.exponentialRampToValueAtTime(end, t + duration)
    g.gain.setValueAtTime(level, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    o.connect(g)
    g.connect(output(ctx))
    o.start()
    o.stop(t + duration)
  }
  return {
    unlock,
    horn() {tone(392,370,.28,.045,'square');tone(494,466,.28,.025,'triangle')},
    roll() {
      tone(95, 45, 2.4, 0.045, 'sawtooth')
    },
    impact() {
      tone(260, 62, 0.22, 0.08)
      tone(480, 110, 0.16, 0.03)
    },
    engine(speed, on) {
      if (!ctx) return
      if (!engine) {
        engine = ctx.createOscillator()
        volume = ctx.createGain()
        engine.type = 'sawtooth'
        engine.connect(volume)
        volume.connect(output(ctx))
        volume.gain.value = 0
        engine.start()
      }
      engine.frequency.setTargetAtTime(35 + speed * 1.4, ctx.currentTime, 0.1)
      volume.gain.setTargetAtTime(on ? 0.012 : 0, ctx.currentTime, 0.08)
    },
    dispose() {
      ctx?.close()
      ctx = null
    },
  }
}
