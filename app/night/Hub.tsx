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
              : 'YOUR GAME NIGHT, SORTED'}
          </small>
          {account.data?.news && <p>{account.data.news}</p>}
          <h1>
            Chai’s ready.
            <br /> <em>Who’s playing?</em>
          </h1>
          <p>Your favourite games, your favourite people. Pull up a chair.</p>
          <div className="rowN">
            <button
              className="gold"
              onClick={() => create(account.data?.me?.favorite || 'poker')}
            >
              <Plus />
              Start a game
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
      <div className="loungeRail">
        <div>
          <span className="statusDot" />
          <span>
            {account.data?.friends?.filter((f) => f.accepted && f.online)
              .length || 0}{' '}
            friends online
          </span>
          <button
            onClick={() =>
              account.data?.me
                ? document
                    .querySelector<HTMLButtonElement>('.presenceChai')
                    ?.click()
                : account.show('Sign in')
            }
          >
            Friends <ArrowUpRight />
          </button>
        </div>
        {(account.data?.rooms?.length ? account.data.rooms : store.rooms || [])
          .slice(0, 1)
          .map((x) => (
            <button key={x.code} onClick={() => join(x.code)}>
              Back to {catalog[x.mode]?.[0] || 'your table'} <ArrowUpRight />
            </button>
          ))}
        {!account.data?.rooms?.length && !store.rooms?.length && (
          <span className="loungeNote">
            Solo tonight? Play a round with Chintu.
          </span>
        )}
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
                  Play {catalog[k][0]} again ↗
                </button>
              ),
          )}
      </div>
      <div className="collectionHeading">
        <div>
          <small>THE LOUNGE</small>
          <h2>What are we playing?</h2>
        </div>
        <p>{Object.keys(catalog).length + 1} games. One place to hang out.</p>
      </div>
      <div className="tabsN" aria-label="Game categories">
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
          {/* A solo page of its own in public/lfg, so it is not a room mode in the catalog */}
          {(filter === categories[0] || filter === categories[2]) && (
            <button
              aria-label="Play LFG night racing"
              onClick={() => location.assign('/lfg/index.html')}
            >
              <img src="/lfg/cover.webp" width="640" height="290" alt="" />
              <ArrowUpRight />
              <b>LFG Night Racing</b>
              <span>Solo</span>
            </button>
          )}
          {Object.entries(catalog).map(([k, [title, icon, min, max]], i) => {
            const category = ['poker', 'rummy', 'teen', 'blackjack'].includes(k)
              ? 1
              : [
                    'ludo',
                    'cricket',
                    'pool',
                    'racing',
                    'snow',
                    'surf',
                    'bowling',
                    'chess',
                    'snakes',
                  ].includes(k)
                ? 2
                : 3
            if (filter !== categories[0] && filter !== categories[category])
              return null
            return (
              <button
                key={k}
                aria-label={`Play ${title}`}
                onClick={() => create(k)}
              >
                {k === 'surf' ? (
                  <img
                    src="/bigwave/cover.webp"
                    width="640"
                    height="290"
                    alt=""
                  />
                ) : (
                  <Cover mode={k} />
                )}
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
      <footer className="loungeFooter">
        <span>Chips With Chai</span>
        <p>A little chai. A little competition.</p>
        <small>Private rooms · Play chips · Good company</small>
      </footer>
    </main>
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
