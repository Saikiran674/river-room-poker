const defaults = { voice: 100, effects: 75, music: 0 }
let levels = { ...defaults }
const buses = new Map<AudioContext, Map<string, GainNode>>()
export function loadMix() {
  try {
    const saved = JSON.parse(localStorage.chaiMix || '{}')
    for (const k of Object.keys(defaults))
      if (Number.isFinite(saved[k]))
        levels[k] = Math.max(0, Math.min(100, saved[k]))
  } catch {}
  return { ...levels }
}
export function volume(channel: string) {
  return levels[channel] / 100
}
export function output(ctx: AudioContext, channel = 'effects') {
  let channels = buses.get(ctx)
  if (!channels) {
    channels = new Map()
    buses.set(ctx, channels)
  }
  if (!channels.has(channel)) {
    const gain = ctx.createGain()
    gain.gain.value = volume(channel)
    gain.connect(ctx.destination)
    channels.set(channel, gain)
  }
  return channels.get(channel)!
}
export function setMix(channel: string, value: number) {
  if (!(channel in defaults)) return
  levels[channel] = Math.max(0, Math.min(100, value))
  try {
    localStorage.chaiMix = JSON.stringify(levels)
  } catch {}
  for (const [ctx, channels] of buses) {
    if (ctx.state === 'closed') {
      buses.delete(ctx)
      continue
    }
    channels
      .get(channel)
      ?.gain.setTargetAtTime(volume(channel), ctx.currentTime, 0.08)
  }
  window.dispatchEvent(new Event('chai-mix'))
}
let music: AudioContext | undefined,
  timer: ReturnType<typeof setInterval> | undefined
export function startMusic() {
  music ??= new AudioContext()
  music.resume().catch(() => {})
  if (timer) return
  let bar = 0
  const play = () => {
    if (!music || document.hidden || !volume('music')) return
    const root = [130.81, 110, 146.83, 98][bar++ % 4]
    for (const ratio of [1, 1.5, 2.5]) {
      const o = music.createOscillator(),
        g = music.createGain(),
        t = music.currentTime
      o.type = 'sine'
      o.frequency.value = root * ratio
      o.connect(g)
      g.connect(output(music, 'music'))
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.025, t + 0.5)
      g.gain.linearRampToValueAtTime(0, t + 3.8)
      o.start(t)
      o.stop(t + 4)
    }
  }
  play()
  timer = setInterval(play, 4000)
}
