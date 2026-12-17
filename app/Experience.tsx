import { createPortal } from 'react-dom'
import { useEffect, useState, useRef } from 'react'
import { Settings2, X, Flag, Trophy } from 'lucide-react'
import { loadMix, setMix, startMusic } from './audio-mix'
import { member, headers } from './session'
import { rewards, stats } from './achievements.mjs'
import { progress } from './xp.mjs'
import { catalog } from './night/catalog.mjs'
import './experience.css'
export function Experience({ account, g, connection, retry }) {
  const [panel, open] = useState(''),
    [mix, levels] = useState(loadMix),
    [message, note] = useState(''),
    [busy, saving] = useState(false)
  const modalRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!panel) return
    const previous = document.activeElement as HTMLElement
    const box = modalRef.current
    const items = () =>
      Array.from(
        box?.querySelectorAll<HTMLElement>(
          'button:not(:disabled),input,textarea,select',
        ) || [],
      )
    items()[0]?.focus()
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return
      const list = items(),
        first = list[0],
        last = list.at(-1)
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last?.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first?.focus()
      }
    }
    box?.addEventListener('keydown', trap)
    return () => {
      box?.removeEventListener('keydown', trap)
      previous?.focus()
    }
  }, [!!panel])
  const [description, write] = useState('')
  const data = account.data,
    cosmetics = data?.cosmetics || {},
    games = data?.games || [],
    { level } = progress(games)
  useEffect(() => {
    document.body.dataset.chaiTheme = cosmetics.theme || 'classic'
    document.body.dataset.celebration = cosmetics.celebration || 'classic'
  }, [cosmetics.theme, cosmetics.celebration])
  useEffect(() => {
    const esc = (e) => {
      if (e.key === 'Escape') open('')
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [])
  async function equip(kind, key) {
    saving(true)
    note('')
    try {
      account.set(
        await member({ op: 'cosmetics', value: { ...cosmetics, [kind]: key } }),
      )
      note('Equipped')
    } catch (e) {
      note(e.message)
    } finally {
      saving(false)
    }
  }
  async function report(e) {
    e.preventDefault()
    saving(true)
    note('')
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: headers(),
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          id: (localStorage.riverId ||= crypto.randomUUID()),
          code: g?.code,
          mode: g?.mode || 'home',
          text: description,
          details: {
            width: innerWidth,
            height: innerHeight,
            browser: navigator.userAgent.slice(0, 220),
            online: navigator.onLine,
            round: g?.round?.id,
            seq: g?.seq,
          },
        }),
      })
      const result = await response.json()
      if (!response.ok || result.error)
        throw Error(result.error || 'Could not send report. Retry in a moment.')
      write('')
      note('Report saved. Reference: ' + result.reference)
    } catch (e) {
      note(e.message)
    } finally {
      saving(false)
    }
  }
  const s = stats(data?.history)
  return (
    <>
      <button
        title="Sound, rewards & help"
        aria-label="Sound, rewards & help"
        onClick={() => {
          open('Sound')
          note('')
        }}
      >
        <Settings2 />
      </button>
      {g &&
        connection !== 'connected' &&
        createPortal(
          <div className="connectionChai" role="status">
            <i />
            {connection === 'offline'
              ? 'You’re offline. Your seat stays saved.'
              : 'Reconnecting to your table…'}
            <button onClick={retry}>Retry now</button>
          </div>,
          document.body,
        )}
      {panel &&
        createPortal(
          <div
            className="experienceShade"
            onClick={(e) => {
              if (e.target === e.currentTarget) open('')
            }}
          >
            <section
              ref={modalRef}
              role="dialog"
              aria-modal="true"
              aria-label="Player settings"
              className="experiencePanel"
            >
              <div className="experienceTitle">
                <h2>Your corner</h2>
                <button aria-label="Close settings" onClick={() => open('')}>
                  <X />
                </button>
              </div>
              <div className="experienceTabs">
                {['Sound', 'Stats & rewards', 'Report a problem'].map((x) => (
                  <button
                    key={x}
                    aria-pressed={x === panel}
                    onClick={() => {
                      open(x)
                      note('')
                    }}
                  >
                    {x}
                  </button>
                ))}
              </div>
              {panel === 'Sound' ? (
                <>
                  <p>Set your own mix. Saved on this device.</p>
                  {Object.entries(mix).map(([channel, value]) => (
                    <label className="mixRow" key={channel}>
                      <span>
                        {channel === 'voice'
                          ? 'Friends’ voices'
                          : channel === 'effects'
                            ? 'Game effects'
                            : 'Lounge music'}
                        <b>{value}%</b>
                      </span>
                      <input
                        aria-label={channel + ' volume'}
                        type="range"
                        min="0"
                        max="100"
                        value={value}
                        onChange={(e) => {
                          const value = +e.target.value
                          setMix(channel, value)
                          levels((v) => ({ ...v, [channel]: value }))
                          if (channel === 'music' && value) startMusic()
                        }}
                      />
                    </label>
                  ))}
                  <small>
                    Music starts when you turn it up. Your microphone mute is
                    separate.
                  </small>
                </>
              ) : panel === 'Report a problem' ? (
                <form onSubmit={report}>
                  <p>
                    Tell us what happened. Game, room and browser details are
                    included automatically. No chat messages, passwords or
                    hidden cards are attached.
                  </p>
                  <textarea
                    aria-label="Problem description"
                    required
                    minLength={10}
                    maxLength={1500}
                    value={description}
                    onChange={(e) => write(e.target.value)}
                    placeholder="What went wrong, and what did you expect?"
                  />
                  <button
                    className="gold"
                    disabled={busy || description.trim().length < 10}
                  >
                    <Flag size={16} />
                    {busy ? 'Sending…' : 'Send report'}
                  </button>
                </form>
              ) : !data?.me ? (
                <>
                  <p>Sign in to save your progress and unlock rewards.</p>
                  <button
                    onClick={() => {
                      open('')
                      account.show('Sign in')
                    }}
                  >
                    Sign in
                  </button>
                </>
              ) : (
                <>
                  <div className="statCards">
                    <div>
                      <b>{games.reduce((n, g) => n + g.played, 0)}</b>Games
                      played
                    </div>
                    <div>
                      <b>{games.reduce((n, g) => n + g.wins, 0)}</b>Wins
                    </div>
                    <div>
                      <b>{s.current}</b>Current streak
                    </div>
                    <div>
                      <b>{s.best}</b>Best in last 30
                    </div>
                  </div>
                  <h3>Friends this week</h3>
                  {data.leaders?.length ? (
                    data.leaders.map((x, i) => (
                      <div className="miniResult" key={x.handle}>
                        <b>
                          {i + 1}. {x.handle}
                        </b>
                        <span>{x.wins} wins</span>
                      </div>
                    ))
                  ) : (
                    <p>Finish a multiplayer game to get on the board.</p>
                  )}
                  <h3>Level {level} · Your collection</h3>
                  <p>
                    Earn 5 XP per multiplayer game and 20 extra for a win.
                    Rewards are cosmetic.
                  </p>
                  <div className="rewardCollection">
                    {rewards.map((r) => (
                      <button
                        key={r.kind + r.key}
                        disabled={busy || level < r.level}
                        aria-pressed={
                          (cosmetics[r.kind] ||
                            (r.kind === 'flair' ? 'none' : 'classic')) === r.key
                        }
                        onClick={() => equip(r.kind, r.key)}
                      >
                        <b>{r.icon}</b>
                        <strong>{r.name}</strong>
                        <small>
                          {r.kind} ·{' '}
                          {level < r.level
                            ? 'Unlocks at level ' + r.level
                            : 'Equip'}
                        </small>
                      </button>
                    ))}
                  </div>
                  <h3>Recent results</h3>
                  {data.history?.slice(0, 8).map((r, i) => (
                    <div className="miniResult" key={i}>
                      <span>{catalog[r.game]?.[0] || r.game}</span>
                      <b>{r.won ? 'Won' : 'Played'}</b>
                      <small>
                        {new Date(Number(r.played)).toLocaleDateString()}
                      </small>
                    </div>
                  ))}
                </>
              )}
              {message && <p role="status">{message}</p>}
            </section>
          </div>,
          document.body,
        )}
    </>
  )
}
