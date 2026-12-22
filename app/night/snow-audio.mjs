import { volume } from '../audio-mix'
export function snowAudio() {
  let ctx,
    master,
    wind,
    edge,
    windGain,
    edgeGain,
    windFilter,
    edgeFilter,
    buffer,
    lastY = 0,
    lastHit = 0,
    lastT = -1
  function impact(strength) {
    if (!ctx || !buffer) return
    const s = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      g = ctx.createGain()
    s.buffer = buffer
    f.type = 'lowpass'
    f.frequency.value = 700
    g.gain.setValueAtTime(strength, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.32)
    s.connect(f).connect(g).connect(master)
    s.start()
    s.stop(ctx.currentTime + 0.34)
    s.onended = () => {
      s.disconnect()
      f.disconnect()
      g.disconnect()
    }
  }
  return {
    unlock() {
      if (!ctx) {
        ctx = new AudioContext()
        buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
        const data = buffer.getChannelData(0)
        let low = 0
        for (let i = 0; i < data.length; i++) {
          const white = Math.random() * 2 - 1
          low = low * 0.97 + white * 0.03
          data[i] = white * 0.15 + low * 1.6
        }
        master = ctx.createGain()
        master.gain.value = 0
        master.connect(ctx.destination)
        wind = ctx.createBufferSource()
        wind.buffer = buffer
        wind.loop = true
        windFilter = ctx.createBiquadFilter()
        windFilter.type = 'lowpass'
        windGain = ctx.createGain()
        windGain.gain.value = 0
        wind.connect(windFilter).connect(windGain).connect(master)
        wind.start()
        edge = ctx.createBufferSource()
        edge.buffer = buffer
        edge.loop = true
        edgeFilter = ctx.createBiquadFilter()
        edgeFilter.type = 'bandpass'
        edgeFilter.frequency.value = 1700
        edgeFilter.Q.value = 0.6
        edgeGain = ctx.createGain()
        edgeGain.gain.value = 0
        edge.connect(edgeFilter).connect(edgeGain).connect(master)
        edge.start()
      }
      if (ctx.state === 'suspended') ctx.resume()
    },
    draw(c, on) {
      if (!ctx) return
      const now = ctx.currentTime,
        speed = Math.min(1, c.v / 32)
      master.gain.setTargetAtTime(on ? volume('effects') * 0.38 : 0, now, 0.08)
      windGain.gain.setTargetAtTime(speed * 0.7, now, 0.12)
      windFilter.frequency.setTargetAtTime(250 + speed * 1700, now, 0.1)
      edgeGain.gain.setTargetAtTime(
        c.y > 0.03 ? 0 : speed * (0.12 + Math.abs(c.steer || 0) * 0.7),
        now,
        0.06,
      )
      if (on && c.t !== lastT) {
        if (lastY > 0.03 && c.y === 0) impact(0.35)
        if (c.hit > lastHit) impact(0.5)
      }
      lastY = c.y
      lastHit = c.hit
      lastT = c.t
    },
    dispose() {
      wind?.stop()
      edge?.stop()
      ctx?.close()
    },
  }
}
