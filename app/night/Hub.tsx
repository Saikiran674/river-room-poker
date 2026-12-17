import { Medal } from '../Progress'
import Cover from './Covers'
import { useState, useEffect } from 'react'
import { ArrowUpRight, Users, Plus } from 'lucide-react'
import { catalog } from './catalog.mjs'
import './night.css'
export function saved(user = 'guest') {
  try {
    return JSON.parse(
      localStorage['chaiClub:' + user] ||
        (user === 'guest' ? localStorage.chaiClub : null) ||
        '{}',
    )
  } catch {
    return {}
  }
}
export function useClub(g, user = 'guest') {
  useEffect(() => {
    if (!g) return
    const store = saved(user),
      me = g.ps[g.me].name
    const group = {
      code: g.code,
      title: g.title || g.code,
      mode: g.mode || 'poker',
      solo: !!g.solo,
      at: Date.now(),
      members: g.ps.filter((p) => !p.left).map((p) => p.name),
    }
    const prior = store.rooms?.find((x) => x.code === g.code)
    group.members = [
      ...new Set([...group.members, ...(prior?.members || [])]),
    ].slice(0, 24)
    store.rooms = [
      group,
      ...(store.rooms || []).filter((x) => x.code !== g.code),
    ].slice(0, 24)
    const history = store.history || []
    for (const m of [...(g.matches || [])].reverse())
      if (m.names.includes(me) && !history.some((x) => x.key === m.key))
        history.unshift({ ...m, me, code: g.code, group: g.title || g.code })
    store.history = history.slice(0, 300)
    try {
      localStorage['chaiClub:' + user] = JSON.stringify(store)
    } catch {}
  }, [
    user,
    g?.code,
    g?.mode,
    g?.matches?.[0]?.key,
    g?.ps.map((p) => p.name).join('|'),
  ])
}
export function Hub({ children, create, join, name, account }) {
  const [filter, set] = useState('All games'),
    [selected, select] = useState(''),
    store = saved(account.data?.me?.handle || 'guest'),
    history = store.history || []
  const records = history.filter((m) => !selected || m.group === selected)
  const people = [...new Set(records.flatMap((m) => m.names))]
  const won = (n) => records.filter((m) => m.winners.includes(n)).length
  const categories = [
    'All games',
    'Cards',
    'Board & sport',
    'Party',
    'My groups',
  ]
  return (
    <main className="hub">
      <section className="hero">
        <div>
          <small>
            {account.data?.me
              ? 'WELCOME BACK · ' + account.data.me.handle.toUpperCase()
              : 'PRIVATE GAME NIGHTS'}
          </small>
          {account.data?.news && <p>{account.data.news}</p>}
          <h1>
            Chai’s ready.
            <br /> <em>Who’s playing?</em>
          </h1>
          <p>One room for every game. Bring your friends and stay on voice.</p>
          <div className="rowN">
            <button
              className="gold"
              onClick={() => create(account.data?.me?.favorite || 'poker')}
            >
              <Plus />
              Create room
            </button>
            <button onClick={() => join('')}>
              <Users />
              Join room
            </button>
          </div>
          {account.data?.me && <Medal compact games={account.data.games} />}
        </div>
        {children}
      </section>
      {account.data?.me && (
        <div className="onlineRail">
          <b>● Friends online</b>
          {account.data.friends
            .filter((f) => f.accepted && f.online)
            .map((f) => (
              <span key={f.handle}>
                {f.avatar} {f.handle}
              </span>
            ))}
          <button
            onClick={() => document.querySelector('.presenceChai')?.click()}
          >
            <Users /> Friends
          </button>
        </div>
      )}
      <div className="quickChai">
        <section className="quickCard">
          <small>Pick up where you left off</small>
          <h3>Back to your table</h3>
          {(account.data?.rooms?.length
            ? account.data.rooms
            : store.rooms || []
          )
            .slice(0, 2)
            .map((x) => (
              <div key={x.code}>
                <p>
                  {catalog[x.mode]?.[0] || 'Game room'} · {x.title || x.code}
                </p>
                <button onClick={() => join(x.code)}>Continue room ↗</button>
              </div>
            ))}
          {!account.data?.rooms?.length && !store.rooms?.length && (
            <p>Your recent rooms will appear here.</p>
          )}
        </section>
        <section className="quickCard">
          <small>The gang is here</small>
          <h3>Friends online</h3>
          {account.data?.friends
            ?.filter((f) => f.accepted && f.online)
            .slice(0, 4)
            .map((f) => (
              <div className="friendQuick" key={f.handle}>
                <span>{f.avatar}</span>
                <b>{f.handle}</b>
                {f.room ? (
                  <button onClick={() => join(f.room)}>
                    Join {catalog[f.mode]?.[0] || 'game'}
                  </button>
                ) : (
                  <small>In the lounge</small>
                )}
              </div>
            ))}
          {!account.data?.friends?.some((f) => f.accepted && f.online) && (
            <p>No friends online yet. Chintu is always ready.</p>
          )}
          <button
            onClick={() =>
              account.data?.me
                ? document.querySelector('.presenceChai')?.click()
                : account.show('Sign in')
            }
          >
            Find your friends
          </button>
        </section>
        <section className="quickCard">
          <small>Your next favourite</small>
          <h3>Make a night of it</h3>
          <p>
            Start a room, invite the group, then vote on the next game without
            leaving voice.
          </p>
          <button
            className="gold"
            onClick={() => create(account.data?.me?.favorite || 'poker')}
          >
            Start game night
          </button>
        </section>
      </div>
      <div className="recentChai" aria-label="Recently played">
        {[
          ...new Set([
            ...(account.data?.history || []).map((x) => x.game),
            ...(store.rooms || []).map((x) => x.mode),
          ]),
        ]
          .slice(0, 6)
          .map(
            (k) =>
              catalog[k] && (
                <button key={k} onClick={() => create(k)}>
                  {catalog[k][1]} Play {catalog[k][0]} again
                </button>
              ),
          )}
      </div>
      <div className="tabsN">
        {categories.map((x) => (
          <button
            key={x}
            aria-pressed={x === filter}
            onClick={() =>
              x === 'My groups' && account.data?.me
                ? account.show('Groups')
                : set(x)
            }
          >
            {x}
          </button>
        ))}
      </div>
      {filter === 'My groups' ? (
        <section>
          <h2>
            {name || 'Your profile'} · {history.length} games ·{' '}
            {history.filter((m) => m.winners.includes(m.me)).length} wins
          </h2>
          <p>
            Saved on this browser. Rejoin a room or start another with the same
            group name.
          </p>
          {store.rooms?.map((x) => (
            <div className="groupN" key={x.code}>
              <div>
                <strong>{x.title}</strong> · {x.code}
                <p>{x.members.join(' · ')}</p>
              </div>
              <button onClick={() => join(x.code)}>Rejoin</button>
              <button onClick={() => create(x.mode, x.title)}>New night</button>
            </div>
          ))}
          <h3>Group leaderboard</h3>
          <select
            aria-label="Filter results by group"
            value={selected}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">All groups</option>
            {[...new Set(history.map((m) => m.group))].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
          {people
            .sort((a, b) => won(b) - won(a))
            .map((n) => (
              <p key={n}>
                {n} · {won(n)} wins in{' '}
                {records.filter((m) => m.names.includes(n)).length} games
              </p>
            ))}
          <h3>Recent results</h3>
          {records.slice(0, 30).map((m) => (
            <p key={m.key}>
              {new Date(m.at).toLocaleDateString()} · {catalog[m.mode][0]} ·{' '}
              {m.winners.join(', ') || 'No winner'}
            </p>
          ))}
        </section>
      ) : (
        <section className="shelf">
          {Object.entries(catalog).map(([k, [title, icon, min, max]], i) => {
            const category = ['poker', 'rummy', 'teen', 'blackjack'].includes(k)
              ? 1
              : [
                    'ludo',
                    'cricket',
                    'pool',
                    'racing',
                    'bowling',
                    'chess',
                    'snakes',
                  ].includes(k)
                ? 2
                : 3
            if (filter !== categories[0] && filter !== categories[category])
              return null
            return (
              <button key={k} onClick={() => create(k)}>
                <Cover mode={k} />
                <ArrowUpRight />
                <b>{title}</b>
                <span>
                  {min}
                  {min !== max ? ' – ' + max : ''} players
                </span>
              </button>
            )
          })}
        </section>
      )}
    </main>
  )
}
export function Menu({ g, act }) {
  const host = g.hostSeat === g.me
  const present = g.ps.filter((p) => !p.left && !p.offline && !p.away).length
  const recent = (g.matches || []).map((m) => m.mode)
  const suitable = Object.keys(catalog).filter(
    (k) =>
      k !== (g.mode || 'poker') &&
      catalog[k][2] <= present &&
      catalog[k][3] >= present,
  )
  const pick = suitable.includes(g.round?.commentary?.next)
    ? g.round.commentary.next
    : suitable.find((k) => !recent.includes(k)) || suitable[0]
  return (
    <>
      <h2>Switch games</h2>
      <p>
        {g.turn >= 0 || (g.round && !g.round.done)
          ? 'Finish this round to switch.'
          : host
            ? 'Choose a game for the room to vote on.'
            : 'The host can propose a game.'}{' '}
        Voice and chat stay connected.
      </p>
      {pick && (
        <p>
          <strong>
            ☕ Chai Mama’s pick for {present} · {catalog[pick][0]}
          </strong>
        </p>
      )}
      <div className="choicesN">
        {Object.entries(catalog).map(([k, [title, icon]]) => (
          <button
            key={k}
            disabled={
              !host ||
              g.proposal ||
              g.turn >= 0 ||
              (g.round && !g.round.done) ||
              k === (g.mode || 'poker')
            }
            onClick={() => act('propose', k)}
          >
            {icon} {title}
          </button>
        ))}
      </div>
    </>
  )
}
export function Vote({ g, act }) {
  const v = g.proposal
  if (!v) return null
  const voted = [...v.yes, ...v.no].includes(g.ps[g.me].name)
  return (
    <div className="ballotN">
      <strong>
        Switch to {catalog[v.mode][0]}? · {v.yes.length} yes · {v.no.length} no
      </strong>
      {!voted && (
        <>
          <button className="gold" onClick={() => act('vote', true)}>
            Yes
          </button>
          <button onClick={() => act('vote', false)}>No</button>
        </>
      )}
      {g.me === g.hostSeat && (
        <button onClick={() => act('cancel')}>Cancel vote</button>
      )}
    </div>
  )
}
export function Scores({ g }) {
  const games = g.matches || [],
    players = [...new Set(games.flatMap((m) => m.names))]
  const wins = (n) => games.filter((m) => m.winners.includes(n)).length
  return (
    <>
      <h3>Game night</h3>
      {players
        .sort((a, b) => wins(b) - wins(a))
        .map((n) => (
          <p key={n}>
            {n} · {wins(n)} wins /{' '}
            {games.filter((m) => m.names.includes(n)).length} played
          </p>
        ))}
      {games.slice(0, 12).map((m) => (
        <small style={{ display: 'block' }} key={m.key}>
          {catalog[m.mode][0]} · {m.winners.join(', ') || 'No winner'}
        </small>
      ))}
      <h3>Chip standings</h3>
    </>
  )
}
