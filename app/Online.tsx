import { catalog } from './night/catalog.mjs'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Users, Maximize, Minimize, X, UserPlus } from 'lucide-react'
import { member } from './session'
import './online.css'
export function Full() {
  const [full, set] = useState(false)
  useEffect(() => {
    const sync = () => set(!!document.fullscreenElement)
    sync()
    document.addEventListener('fullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      document.body.classList.remove('focusChai')
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    }
  }, [])
  async function toggle() {
    if (document.fullscreenElement) return document.exitFullscreen()
    if (!full && document.fullscreenEnabled) {
      try {
        await document.documentElement.requestFullscreen()
        return
      } catch {}
    }
    document.body.classList.toggle('focusChai', !full)
    set(!full)
  }
  return (
    <button
      aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
      title={full ? 'Exit fullscreen' : 'Fullscreen'}
      onClick={toggle}
    >
      {full ? <Minimize /> : <Maximize />}
    </button>
  )
}
export default function Online({ account, room, join }) {
  const [expanded, open] = useState(false),
    [later, hide] = useState([]),
    [status, note] = useState(''),
    [busy, set] = useState(false)
  const d = account.data
  useEffect(() => {
    const esc = (e) => {
      if (e.key === 'Escape') open(false)
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [])
  useEffect(() => {
    if (room && d?.invites?.some((x) => x.room === room))
      member({ op: 'dismiss', code: room })
        .then(account.set)
        .catch(() => {})
  }, [room, d?.invites?.find((x) => x.room === room)?.created])
  if (!d?.me) return null
  const friends = d.friends
    .filter((f) => f.accepted)
    .sort((a, b) => +b.online - +a.online)
  const count = friends.filter((f) => f.online).length
  const list = [
    ...d.invites
      .filter((x) => x.room !== room)
      .map((x) => ({ ...x, key: x.room + x.created })),
    ...d.friends
      .filter((f) => !f.accepted && !f.outgoing)
      .map((f) => ({ ...f, key: '@' + f.handle })),
  ]
  const popup = list.find((x) => !later.includes(x.key))
  async function run(op, data) {
    if (busy) return
    set(true)
    note('')
    try {
      account.set(await member({ op, ...data }))
      if (op === 'invite') note('Invited ' + data.target)
      if (op === 'request') note('Request sent')
    } catch (e) {
      note(e.message)
    } finally {
      set(false)
    }
  }
  function alert(x) {
    const invite = !!x.room
    return (
      <section key={x.key} className="noticeChai" role="status">
        <b>{invite ? 'Game invitation' : 'Friend request'}</b>
        <p>
          <strong>{x.handle}</strong>
          {invite
            ? ' invited you to ' +
              (catalog[x.mode]?.[0] || 'a game') +
              ' · ' +
              x.room
            : ' wants to be friends'}
        </p>
        <div>
          <button
            disabled={busy}
            className="gold"
            onClick={() => {
              if (!invite) return run('accept', { target: x.handle })
              if (room)
                window.open(
                  '/?table=' + encodeURIComponent(x.room),
                  '_blank',
                  'noopener',
                )
              else {
                account.show('')
                join(x.room)
              }
              open(false)
              hide((old) => [...old, x.key])
            }}
          >
            {invite ? (room ? 'Join in new tab' : 'Join room') : 'Accept'}
          </button>
          <button
            disabled={busy}
            onClick={() =>
              invite
                ? run('dismiss', { code: x.room })
                : run('remove', { target: x.handle })
            }
          >
            Decline
          </button>
          {!expanded && (
            <button onClick={() => hide((old) => [...old, x.key])}>
              Later
            </button>
          )}
        </div>
      </section>
    )
  }
  return (
    <>
      <button
        className="presenceChai"
        aria-label={'Friends online · ' + count}
        onClick={() => {
          open(!expanded)
          note('')
        }}
      >
        <Users />
        <b>{count}</b>
        <span>online</span>
        {list.length > 0 && <i>{list.length}</i>}
      </button>
      {createPortal(
        expanded ? (
          <div
            className="onlineShade"
            onClick={(e) => {
              if (e.target === e.currentTarget) open(false)
            }}
          >
            <aside
              className="socialChai"
              role="dialog"
              aria-label="Friends online"
            >
              <button
                className="x"
                onClick={() => open(false)}
                aria-label="Close friends"
              >
                <X />
              </button>
              <h2>Friends · {count} online</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  run('request', { target: e.currentTarget.username.value })
                  e.currentTarget.reset()
                }}
              >
                <input
                  required
                  name="username"
                  placeholder="Friend’s username"
                  maxLength={16}
                />
                <button aria-label="Send request" disabled={busy}>
                  <UserPlus />
                </button>
              </form>
              <strong role="status">{status}</strong>
              {list.map(alert)}
              {!friends.length && (
                <p>Add a friend by username to see when they’re online.</p>
              )}
              {friends.map((f) => (
                <div className="buddyChai" key={f.handle}>
                  <b>{f.avatar}</b>
                  <div>
                    {f.handle}
                    <small>{f.online ? '🟢 Online' : 'Offline'}</small>
                  </div>
                  {f.room && f.room !== room && <button onClick={()=>{join(f.room);open(false)}}>Join game</button>}
                  {room && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        run('invite', { code: room, target: f.handle })
                      }
                    >
                      Invite
                    </button>
                  )}
                </div>
              ))}
            </aside>
          </div>
        ) : popup ? (
          <aside className="popChai">
            {alert(popup)}
            {status && <small>{status}</small>}
          </aside>
        ) : null,
        document.body,
      )}
    </>
  )
}
