import GoogleSignIn from './GoogleSignIn'
import { finishGoogleReturn } from './google-auth.mjs'
import { Medal } from './Progress'
import { useEffect, useState } from 'react'
import { member, setToken } from './session'
import { catalog } from './night/catalog.mjs'
import { Identity } from './Club'
import { X } from 'lucide-react'
import './account.css'

export function useAccount() {
  const [auth, init] = useState(null),
    [data, set] = useState(null),
    [error, fail] = useState(''),
    [ready, done] = useState(false)
  const [panel, show] = useState('')
  useEffect(() => {
    let closed = false,
      sub
    ;(async () => {
      const cfg = await fetch('/api/config').then((r) => (r.ok ? r.json() : {}))
      if (!cfg.url) return
      const { createClient } = await import('@supabase/supabase-js')
      const callbackLocation = {search: location.search, hash: location.hash}
      const client = createClient(cfg.url, cfg.key, {
        auth: { flowType: 'pkce', detectSessionInUrl: true },
      })
      if (closed) return
      init({ client, cfg })
      let current
      async function changed(s) {
        setToken(s?.access_token || '')
        if (current === s?.user.id) return
        current = s?.user.id
        if (!s) {
          set(null)
          show('')
          return
        }
        let profile
        try { profile = await member({ op: 'load' }) }
        catch(e) { if(current===s.user.id)current=undefined;throw e }
        if (current !== s.user.id || closed) return
        set(profile)
        fail('')
        if (!profile.me) show('Profile')
        else show(p=>['Sign in','Sign up','Profile','Reconnect'].includes(p)?'':p)
      }
      const result = await client.auth.getSession()
      const oauthReturn = finishGoogleReturn(callbackLocation, history, sessionStorage)
      if (result.error && !oauthReturn) throw result.error
      if (oauthReturn && (result.error || !result.data.session)) {
        fail('Google sign-in was canceled or could not finish. Please try again.')
        show('Sign in')
      }
      await changed(result.data.session).catch((e) => {
        fail(e.message)
        show('Reconnect')
      })
      sub = client.auth.onAuthStateChange((event, s) => {
        if (event === 'SIGNED_OUT' || (current && s && current !== s.user.id)) {
          location.replace('/')
          return
        }
        changed(s).catch((e) => {fail(e.message);show('Reconnect')})
      }).data.subscription
    })()
      .catch((e) => fail(e.message))
      .finally(() => done(true))
    return () => {
      closed = true
      sub?.unsubscribe()
    }
  }, [])
  useEffect(() => {
    if (!data?.me) return
    let pending = false,
      closed = false
    const tick = () => {
      if (pending || closed) return
      pending = !document.hidden
      if (!document.hidden)
        member({ op: panel ? 'load' : 'ping' })
          .then((d) => !closed && set((old) => old && { ...old, ...d }))
          .finally(() => {
            pending = false
          })
          .catch((e) => fail(e.message))
    }
    document.addEventListener('visibilitychange', tick)
    const timer = setInterval(tick, panel ? 8000 : 4500)
    return () => {
      closed = true
      document.removeEventListener('visibilitychange', tick)
      clearInterval(timer)
    }
  }, [!!data?.me, panel])
  async function retry() {
    fail('')
    try {
      const result=await auth.client.auth.getSession()
      if(result.error)throw result.error
      const session=result.data.session
      if(!session){setToken('');set(null);show('Sign in');return}
      setToken(session.access_token)
      const profile=await member({op:'load'})
      set(profile);show(profile.me?'':'Profile')
    } catch(e) {fail(e.message);show('Reconnect')}
  }
  return { auth, data, set, panel, show, error, fail, ready, retry }
}

function Login({ auth, close, initial, initialError }) {
  const [mode, setMode] = useState(initial)
  const [email, address] = useState('')
  const [password, change] = useState('')
  const [repeat, confirm] = useState('')
  const [code, enter] = useState('')
  const [sent, wait] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, fail] = useState(initialError || '')
  const [notice, inform] = useState('')
  const signup = mode === 'Sign up'
  const reset = mode === 'Reset password'
  const client = auth.client.auth
  function open(next) {
    setMode(next)
    wait(false)
    enter('')
    change('')
    confirm('')
    fail('')
    inform('')
  }
  async function submit(e, resend = false) {
    e.preventDefault()
    if (busy) return
    fail('')
    inform('')
    if (
      !resend &&
      ((signup && !sent) || (reset && sent)) &&
      password !== repeat
    ) {
      fail('Passwords don’t match. Please enter the same password twice.')
      return
    }
    setBusy(true)
    const dest = email.trim()
    const token = code.trim()
    try {
      if (reset && sent && !resend) {
        // Keep the recovery session separate until the password has been changed.
        const { createClient } = await import('@supabase/supabase-js')
        const temporary = createClient(auth.cfg.url, auth.cfg.key, {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
            storageKey: 'chai-recovery',
          },
        }).auth
        const verified = await temporary.verifyOtp({
          email: dest,
          token,
          type: 'recovery',
        })
        if (verified.error) throw verified.error
        try {
          const updated = await temporary.updateUser({ password })
          if (updated.error)
            throw new Error(
              updated.error.message + ' Request a new code to try again.',
            )
        } finally {
          await temporary.signOut({ scope: 'local' }).catch(() => {})
        }
        open('Sign in')
        inform('Password saved. Sign in with your new password.')
        return
      }
      let result
      if (reset) result = await client.resetPasswordForEmail(dest)
      else if (!signup)
        result = await client.signInWithPassword({ email: dest, password })
      else if (resend)
        result = await client.resend({ type: 'signup', email: dest })
      else if (sent)
        result = await client.verifyOtp({ email: dest, token, type: 'email' })
      else result = await client.signUp({ email: dest, password })
      if (result.error) throw result.error
      if (result.data?.session) {
        if (!signup) close()
        return
      }
      if (signup && !sent && result.data?.user?.identities?.length === 0) {
        fail('If you already have an account, sign in or use Forgot password.')
        return
      }
      if (signup || reset) {
        wait(true)
        enter('')
        if (signup) {
          change('')
          confirm('')
        }
        if (resend) inform('New code requested. Use the latest email.')
      }
    } catch (error) {
      fail(
        error.code === 'invalid_credentials'
          ? 'Email or password is incorrect. If you joined using a code, choose Forgot password.'
          : error.message,
      )
    } finally {
      setBusy(false)
    }
  }
  const newPassword = (signup && !sent) || (reset && sent)
  return (
    <>
      <small>CHIPS WITH CHAI</small>
      <h2>{sent && signup ? 'Check your email' : mode}</h2>
      <p>
        {sent ? (
          <>
            Enter the code sent to <strong>{email.trim()}</strong>.
          </>
        ) : signup ? (
          'Create a player account to save your games and friends.'
        ) : reset ? (
          'We’ll email you a code to set or reset your password.'
        ) : (
          'Welcome back. Pick up where you left off.'
        )}
      </p>
      {!reset&&!sent&&<GoogleSignIn auth={auth} busy={busy} setBusy={setBusy} fail={fail}/>}
      <form onSubmit={submit}>
        {!sent && (
          <label>
            Email address
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              readOnly={busy}
              onChange={(e) => address(e.target.value)}
            />
          </label>
        )}
        {sent && (
          <label>
            Verification code
            <input
              key="code"
              autoFocus
              required
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9]+"
              value={code}
              readOnly={busy}
              onChange={(e) => enter(e.target.value.trim())}
            />
          </label>
        )}
        {(newPassword || mode === 'Sign in') && (
          <label>
            {reset ? 'New password' : 'Password'}
            <input
              required
              type="password"
              autoComplete={newPassword ? 'new-password' : 'current-password'}
              minLength={newPassword ? 10 : undefined}
              placeholder={newPassword ? 'At least 10 characters' : undefined}
              value={password}
              readOnly={busy}
              onChange={(e) => change(e.target.value)}
            />
          </label>
        )}
        {newPassword && (
          <label>
            Confirm password
            <input
              required
              type="password"
              autoComplete="new-password"
              minLength={10}
              value={repeat}
              readOnly={busy}
              onChange={(e) => confirm(e.target.value)}
            />
          </label>
        )}
        {err && <p role="alert">{err}</p>}
        {notice && <p role="status">{notice}</p>}
        <button className="gold" disabled={busy}>
          {busy
            ? 'Please wait…'
            : mode === 'Sign in'
              ? 'Sign in'
              : !sent
                ? 'Send code'
                : signup
                  ? 'Verify and create account'
                  : 'Save password'}
        </button>
        <div className="authLinks">
          {sent ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={(e) => submit(e, true)}
              >
                Resend code
              </button>
              <button type="button" disabled={busy} onClick={() => open(mode)}>
                Change email
              </button>
            </>
          ) : (
            mode === 'Sign in' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => open('Reset password')}
              >
                Forgot password?
              </button>
            )
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => open(mode === 'Sign in' ? 'Sign up' : 'Sign in')}
          >
            {mode === 'Sign in' ? 'Sign up' : 'Back to sign in'}
          </button>
        </div>
      </form>
    </>
  )
}
function Editor({ me, run, auth }) {
  const [form, patch] = useState(
    me || {
      handle: '',
      bio: '',
      gender: '',
      face: '🧑🏽',
      color: '#edb35e',
      favorite: 'poker',
    },
  )
  const [password, change] = useState(''),
    [note, msg] = useState('')
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          run('save', form)
        }}
      >
        <label>
          Username
          <input
            required
            readOnly={!!me}
            minLength={3}
            maxLength={16}
            pattern="[A-Za-z0-9_]{3,16}"
            value={form.handle}
            onChange={(e) =>
              patch({ ...form, handle: e.target.value.toLowerCase() })
            }
          />
        </label>
        <small>
          This is your permanent name at the table. Email and phone stay
          private.
        </small>
        <Identity prefs={form} update={patch} entering />
        <label>
          About me
          <input
            maxLength={120}
            value={form.bio}
            onChange={(e) => patch({ ...form, bio: e.target.value })}
          />
        </label>
        <label>
          Favorite game
          <select
            value={form.favorite}
            onChange={(e) => patch({ ...form, favorite: e.target.value })}
          >
            {Object.keys(catalog).map((k) => (
              <option key={k} value={k}>
                {catalog[k][0]}
              </option>
            ))}
          </select>
        </label>
        <button className="gold" disabled={!form.gender}>
          {me ? 'Save profile' : 'Create profile'}
        </button>
      </form>
      {me && (
        <details>
          <summary>Set or reset password</summary>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const { error } = await auth.client.auth.updateUser({ password })
              change('')
              msg(error?.message || 'Password updated.')
            }}
          >
            <input
              aria-label="New password"
              autoComplete="new-password"
              type="password"
              required
              minLength={10}
              placeholder="At least 10 characters"
              value={password}
              onChange={(e) => change(e.target.value)}
            />
            <button>Update password</button>
            {note}
          </form>
        </details>
      )}
    </>
  )
}
function Send({ label, action }) {
  return (
    <form
      className="inlineAcct"
      onSubmit={(e) => {
        e.preventDefault()
        action(e.currentTarget.elements.namedItem('entry').value.trim())
        e.currentTarget.reset()
      }}
    >
      <input
        name="entry"
        placeholder={label}
        aria-label={label}
        required
        maxLength={280}
      />
      <button>Send</button>
    </form>
  )
}
export function Account({ account, room, join }) {
  const { auth, data: d, panel, show, set, fail, error } = account
  const [status, note] = useState('')
  if (room && !d?.me) return null
  if (!auth) return error ? <small>Account service unavailable</small> : null
  const me = d?.me,
    pending = me
      ? d.invites.length +
        d.friends.filter((f) => !f.outgoing && !f.accepted).length
      : 0
  const close = () => {
    show('')
    fail('')
    note('')
  }
  async function run(op, extra = {}) {
    fail('')
    note('')
    try {
      const next = await member({ op, ...extra })
      set(next)
      if (op === 'save') {
        close()
        return
      }
      if (op === 'invite') note('Invite sent.')
    } catch (e) {
      fail(e.message)
    }
  }
  const logout = async () => {
    await auth.client.auth.signOut({ scope: 'local' })
    location.replace('/')
  }
  const games = me ? d.games.reduce((n, x) => n + x.played, 0) : 0,
    wins = me ? d.games.reduce((n, x) => n + x.wins, 0) : 0
  return (
    <>
      <button
        aria-label={me ? 'My account' : 'Sign in'}
        className="acctBtn"
        onClick={() => {
          show(!me ? 'Sign in' : room ? 'Friends' : 'Stats')
          if (me) run('load')
        }}
      >
        {me ? (
          <>
            {me.face}
            <span>{me.handle}</span>
          </>
        ) : (
          'Sign in'
        )}
        {pending > 0 && <strong>{pending}</strong>}
      </button>
      {!d && (
        <button className="acctBtn signupBtn" onClick={() => show('Sign up')}>
          Sign up
        </button>
      )}
      {panel && (
        <div className="overlay acctOverlay">
          <section
            className="dialog acct"
            role="dialog"
            aria-modal="true"
            aria-label="Player account"
          >
            {(!d || me) && (
              <button className="x" onClick={close} aria-label="Close account">
                <X />
              </button>
            )}
            {!d && panel==='Reconnect' ? <><h2>Could not load your account</h2><p>Your saved session is still on this device. Retry loading your profile.</p>{error&&<p role="alert">{error}</p>}<button className="gold" onClick={()=>account.retry()}>Retry account</button><button onClick={logout}>Sign out</button></> : !d ? (
              <Login
                auth={auth}
                initialError={error}
                close={close}
                initial={panel === 'Sign up' ? panel : 'Sign in'}
              />
            ) : (
              <>
                <h2>
                  {me ? me.face + ' @' + me.handle : 'Your player profile'}
                </h2>
                {me && (
                  <div className="acctTabs">
                    {[
                      'Stats',
                      'Friends',
                      'Groups',
                      'Profile',
                      ...(d.staff ? ['Admin'] : []),
                    ].map((k) => (
                      <button
                        key={k}
                        aria-pressed={k === panel}
                        onClick={() => {
                          show(k)
                          run('load')
                        }}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                )}
                {d.news && <p>{d.news}</p>}
                {!me || panel === 'Profile' ? (
                  <Editor me={me} run={run} auth={auth} />
                ) : panel === 'Stats' ? (
                  <>
                    <Medal games={d.games} />
                    <div className="numbers">
                      {[
                        [games, 'Games'],
                        [wins, 'Wins'],
                        [
                          games ? Math.round((100 * wins) / games) + '%' : '–',
                          'Win rate',
                        ],
                        [games * 5 + wins * 20, 'XP'],
                      ].map(([n, t]) => (
                        <div key={t}>
                          <strong>{n}</strong>
                          {t}
                        </div>
                      ))}
                    </div>
                    <p>
                      {wins >= 10
                        ? '🏆 Ten wins'
                        : wins
                          ? '🥇 First win'
                          : games
                            ? '🎮 First match'
                            : 'Play a game to earn your first badge.'}{' '}
                      {d.games.length >= 3 && ' · 🌟 All-rounder'}
                    </p>
                    {d.games.map((x) => (
                      <div className="entry" key={x.game}>
                        {catalog[x.game][0]}{' '}
                        <strong>
                          {x.wins} wins / {x.played}
                        </strong>
                      </div>
                    ))}
                    <h3>Friends · Last 7 days</h3>
                    {d.leaders.map((f) => (
                      <div className="entry" key={f.handle}>
                        {f.handle}
                        <strong>{f.wins} wins</strong>
                      </div>
                    ))}
                    <h3>Recent games</h3>
                    {d.history.map((x, i) => (
                      <div className="entry" key={i}>
                        {new Date(+x.played).toLocaleDateString()} ·{' '}
                        {catalog[x.game][0]} ·{' '}
                        {x.won ? 'Won · +25 XP' : 'Played · +5 XP'}
                        {!room && (
                          <button
                            onClick={() => {
                              close()
                              join(x.room)
                            }}
                          >
                            Rejoin
                          </button>
                        )}
                      </div>
                    ))}
                  </>
                ) : panel === 'Friends' ? (
                  <>
                    <Send
                      label="Friend’s username"
                      action={(target) => run('request', { target })}
                    />
                    {d.invites.map((x) => (
                      <div key={x.room} className="entry">
                        {x.handle} invited you · {x.room}
                        {!room && (
                          <button
                            onClick={() => {
                              close()
                              join(x.room)
                            }}
                          >
                            Join
                          </button>
                        )}
                        <button
                          onClick={() => run('dismiss', { code: x.room })}
                        >
                          Dismiss
                        </button>
                      </div>
                    ))}
                    {d.friends.map((f) => (
                      <div className="entry" key={f.handle}>
                        <div>
                          {f.avatar} {f.handle}{' '}
                          <small>
                            {f.accepted
                              ? f.online
                                ? '● Online'
                                : 'Offline'
                              : f.outgoing
                                ? 'Requested'
                                : 'Wants to connect'}
                          </small>
                          <p>{f.bio}</p>
                        </div>
                        {f.accepted && room && (
                          <button
                            onClick={() =>
                              run('invite', { target: f.handle, code: room })
                            }
                          >
                            Invite
                          </button>
                        )}
                        {!f.accepted && !f.outgoing && (
                          <button
                            onClick={() => run('accept', { target: f.handle })}
                          >
                            Accept
                          </button>
                        )}
                        <button
                          onClick={() => run('remove', { target: f.handle })}
                        >
                          {f.accepted
                            ? 'Remove'
                            : f.outgoing
                              ? 'Cancel'
                              : 'Decline'}
                        </button>
                      </div>
                    ))}
                    <p>Open Friends inside a room to invite players.</p>
                  </>
                ) : panel === 'Groups' ? (
                  <>
                    <Send
                      label="New group name"
                      action={(title) => run('club', { title })}
                    />
                    {d.clubs.map((c) => (
                      <details key={c.id}>
                        <summary>
                          {c.title} · {c.roster.length}
                        </summary>
                        <p>{c.roster.join(', ')}</p>
                        {c.owner ? (
                          <Send
                            label="Add friend by username"
                            action={(target) =>
                              run('add', { target, club: c.id })
                            }
                          />
                        ) : (
                          <button
                            onClick={() => run('leaveClub', { club: c.id })}
                          >
                            Leave group
                          </button>
                        )}
                        {d.posts
                          .filter((p) => p.club === c.id)
                          .slice(0, 20)
                          .reverse()
                          .map((p, i) => (
                            <p key={i}>
                              <strong>{p.handle}</strong> {p.body}
                            </p>
                          ))}
                        <Send
                          label="Message group"
                          action={(body) => run('post', { body, club: c.id })}
                        />
                      </details>
                    ))}
                  </>
                ) : (
                  d.staff && (
                    <>
                      <details><summary>Player reports ({d.reports?.length||0})</summary>{d.reports?.map(r=><article key={r.id}><b>{r.mode} · {r.id.slice(0,8)}</b><p>{r.body}</p><small>{r.room} · {new Date(Number(r.created)).toLocaleString()}</small><pre style={{whiteSpace:'pre-wrap'}}>{r.details}</pre></article>)}</details>
                      <p>
                        {d.staff.total} players · {d.staff.online} online ·{' '}
                        {d.staff.rooms} active rooms
                      </p>
                      <p>
                        {d.staff.daily} daily · {d.staff.monthly} monthly ·{' '}
                        {d.staff.ai} AI attempts today on this server · Top game{' '}
                        {d.staff.popular || '–'}
                      </p>
                      <Send
                        label="Announcement"
                        action={(body) => run('announce', { body })}
                      />
                      {['suspend', 'restore'].map((op) => (
                        <Send
                          key={op}
                          label={op + ' username'}
                          action={(target) =>
                            confirm(op + ' @' + target + '?') &&
                            run(op, { target })
                          }
                        />
                      ))}
                    </>
                  )
                )}
                {!room && <button onClick={logout}>Sign out</button>}
              </>
            )}
            {status && <p role="status">{status}</p>}
            {error && <p role="alert">{error}</p>}
          </section>
        </div>
      )}
    </>
  )
}
