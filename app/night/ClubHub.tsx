import { useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Search,
  Users,
  Plus,
  Coffee,
  X,
  ChevronRight,
} from "lucide-react";
import { catalog } from "./catalog.mjs";
import { saved } from "./Hub";
import Cover from "./Covers";
import { Medal } from "../Progress";
import { exitClubPreview } from "../ClubDesign";
const featured = [
  {
    key: "poker",
    tag: "THE ORIGINAL",
    line: "A good hand. An even better bluff.",
    image: "/club/poker.webp",
    note: "2–10 players",
  },
  {
    key: "pool",
    tag: "ONE MORE RACK",
    line: "Find your angle. Call your shot.",
    image: "/club/pool.webp",
    note: "2 players",
  },
  {
    key: "surf",
    tag: "BIG WAVE ENERGY",
    line: "Same wave. Six different stories.",
    image: "/bigwave/cover.webp",
    note: "1–6 players",
  },
];
function category(k) {
  return ["poker", "rummy", "teen", "blackjack"].includes(k)
    ? "Cards"
    : ["mafia", "draw", "act", "quiz", "dare", "vote", "lie"].includes(k)
      ? "Party"
      : "Board & sport";
}
export default function ClubHub({ create, join, account, name }) {
  const [filter, setFilter] = useState("All games"),
    [query, search] = useState("");
  const data = account.data,
    me = data?.me,
    store = saved(me?.handle || "guest");
  const friends = (data?.friends || [])
    .filter((f) => f.accepted)
    .sort((a, b) => Number(b.online) - Number(a.online));
  const online = friends.filter((f) => f.online).length;
  const rooms = (data?.rooms?.length ? data.rooms : store.rooms || [])
    .filter((x) => !x.solo)
    .slice(0, 3);
  const games = Object.entries(catalog).filter(
    ([key, [title]]) =>
      (filter === "All games" || category(key) === filter) &&
      title.toLowerCase().includes(query.toLowerCase().trim()),
  );
  function openFriends() {
    if (me) document.querySelector<HTMLButtonElement>(".presenceChai")?.click();
    else account.show("Sign in");
  }
  return (
    <main className="clubLobby">
      <div className="clubPreview">
        <span>
          <i />
          DESIGN PREVIEW
        </span>
        <p>
          A new look for your game night. Your rooms and rules stay the same.
        </p>
        <button onClick={exitClubPreview}>
          Current design <ArrowUpRight size={14} />
        </button>
      </div>
      <div className="clubWelcome">
        <div>
          <small>YOUR PRIVATE GAME CLUB</small>
          <h1>
            {me ? (
              <>
                Good to see you, <em>{me.handle}.</em>
              </>
            ) : (
              <>
                Chai’s ready. <em>You in?</em>
              </>
            )}
          </h1>
          <p>Pull up a chair. Bring your people. Stay for another round.</p>
        </div>
        <div className="clubQuick">
          <button onClick={() => join("")}>
            <Users size={17} />
            Join a room
          </button>
          <button
            className="gold"
            onClick={() => create(me?.favorite || "poker")}
          >
            <Plus size={17} />
            Start a room
          </button>
        </div>
      </div>
      <button className="clubMobileFriends" onClick={openFriends}>
        <Users size={18} />
        <span>
          <b>{me ? `${online} friends online` : "Bring your people"}</b>
          <small>
            {me
              ? "Friends, requests & invitations"
              : "Sign in to find and invite friends"}
          </small>
        </span>
        <ArrowRight size={17} />
      </button>
      <div className="clubLobbyGrid">
        <div className="clubCollection">
          <div className="clubSectionTitle">
            <h2>Make a night of it.</h2>
            <span>Three ways to get started</span>
          </div>
          <section className="clubFeatured" aria-label="Featured games">
            {featured.map((f, i) => (
              <button
                key={f.key}
                className={"clubFeature feature-" + f.key}
                aria-label={"Play " + catalog[f.key][0]}
                onClick={() => create(f.key)}
              >
                <div className="clubFeatureArt">
                  <img
                    src={f.image}
                    alt=""
                    width="640"
                    height="400"
                    fetchPriority={i === 0 ? "high" : "auto"}
                  />
                  <span className="clubFeatureTag">{f.tag}</span>
                  <span className="clubPlay">
                    <ArrowUpRight />
                  </span>
                </div>
                <div className="clubFeatureText">
                  <small>{f.note}</small>
                  <h3>{catalog[f.key][0]}</h3>
                  <p>{f.line}</p>
                  <span>
                    Take a seat <ArrowRight size={15} />
                  </span>
                </div>
              </button>
            ))}
          </section>
          <div className="clubSolo">
            <div className="clubChintu">☕</div>
            <div>
              <b>Friends running late?</b>
              <p>
                Chintu’s always up for a round. Choose a game, then solo
                practice.
              </p>
            </div>
            <button onClick={() => create("poker")}>
              Meet Chintu <ChevronRight size={15} />
            </button>
          </div>
          <section
            id="club-games"
            className="clubGames"
            aria-label="Game collection"
          >
            <div className="clubSectionTitle">
              <h2>The game shelf</h2>
              <label className="clubSearch">
                <Search size={17} />
                <input
                  aria-label="Find a game"
                  type="search"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                  placeholder="Find your game"
                />
                {query && (
                  <button aria-label="Clear search" onClick={() => search("")}>
                    <X size={14} />
                  </button>
                )}
              </label>
            </div>
            <div className="clubFilters" aria-label="Game categories">
              {["All games", "Cards", "Board & sport", "Party"].map((c) => (
                <button
                  aria-pressed={filter === c}
                  key={c}
                  onClick={() => setFilter(c)}
                >
                  {c}
                </button>
              ))}
              <span>{games.length} games</span>
            </div>
            <div className="clubGameGrid">
              {games.map(([key, [title, icon, min, max]]) => (
                <button
                  key={key}
                  aria-label={"Choose " + title}
                  onClick={() => create(key)}
                >
                  <div className="clubMiniArt">
                    {key === "surf" ? (
                      <img
                        src="/bigwave/cover.webp"
                        alt=""
                        loading="lazy"
                        width="320"
                        height="145"
                      />
                    ) : (
                      <Cover mode={key} />
                    )}
                  </div>
                  <div>
                    <b>{title}</b>
                    <small>
                      {min}
                      {min !== max ? "–" + max : ""} players
                    </small>
                  </div>
                  <ArrowUpRight size={15} />
                </button>
              ))}
            </div>
            {!games.length && (
              <div className="clubEmpty">
                <Search />
                <h3>No games match that search.</h3>
                <button
                  onClick={() => {
                    search("");
                    setFilter("All games");
                  }}
                >
                  Browse all games
                </button>
              </div>
            )}
          </section>
        </div>
        <aside className="clubSocial" aria-label="Your people and rooms">
          <section>
            <div className="clubAsideTitle">
              <h2>Your people</h2>
              <span>
                <i />
                {online} online
              </span>
            </div>
            {me ? (
              <>
                {friends.length ? (
                  <div className="clubFriendList">
                    {friends.slice(0, 6).map((f) => (
                      <div className="clubFriend" key={f.handle}>
                        <span
                          className={"clubFace " + (f.online ? "isOnline" : "")}
                        >
                          {f.avatar || "☕"}
                        </span>
                        <div>
                          <b>{f.handle}</b>
                          <small>
                            {f.room
                              ? "At a table"
                              : f.online
                                ? "Ready to play"
                                : "Offline"}
                          </small>
                        </div>
                        {f.room ? (
                          <button
                            aria-label={"Join " + f.handle}
                            onClick={() => join(f.room)}
                          >
                            <ArrowUpRight size={17} />
                          </button>
                        ) : (
                          <span className="clubFriendStatus">
                            {f.online ? "Online" : "Away"}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="clubEmpty">
                    <Users />
                    <b>Your next game starts here.</b>
                    <p>Add friends by username and see who’s around.</p>
                  </div>
                )}
                <button className="clubAsideAction" onClick={openFriends}>
                  Find & invite friends <Plus size={16} />
                </button>
              </>
            ) : (
              <div className="clubGuest">
                <div className="clubGuestIcons">
                  <span>☕</span>
                  <Users size={24} />
                  <span>♠</span>
                </div>
                <h3>Better with your people.</h3>
                <p>
                  Sign in to see friends, send invitations, and keep your wins.
                </p>
                <button
                  className="gold"
                  onClick={() => account.show("Sign up")}
                >
                  Join the club <ArrowRight size={16} />
                </button>
                <button onClick={() => account.show("Sign in")}>
                  Already a member? Sign in
                </button>
              </div>
            )}
          </section>
          <section className="clubRooms">
            <div className="clubAsideTitle">
              <h2>Your tables</h2>
              <small>Pick up where you left off</small>
            </div>
            {rooms.length ? (
              rooms.map((r) => (
                <button
                  className="clubResume"
                  key={r.code}
                  onClick={() => join(r.code)}
                >
                  <span>{catalog[r.mode]?.[1] || "♠"}</span>
                  <div>
                    <b>{r.title || catalog[r.mode]?.[0] || "Your room"}</b>
                    <small>
                      {catalog[r.mode]?.[0]} · {r.code}
                    </small>
                  </div>
                  <ChevronRight size={16} />
                </button>
              ))
            ) : (
              <p>
                No recent tables yet. Start a room and share its invite link.
              </p>
            )}
            <button className="clubAsideAction" onClick={() => join("")}>
              Have a room code? <ArrowRight size={15} />
            </button>
          </section>
          {me && (
            <section className="clubProgress">
              <h2>Your club card</h2>
              <Medal compact games={data.games} />
              <button
                className="clubAsideAction"
                onClick={() => account.show("Groups")}
              >
                Your groups <Users size={16} />
              </button>
              <button
                className="clubAsideAction"
                onClick={() => account.show("Stats")}
              >
                Stats & achievements <ArrowUpRight size={16} />
              </button>
            </section>
          )}
          <div className="clubHouseNote">
            <Coffee size={22} />
            <p>
              Play chips. Real friendships.
              <br />
              The only stakes are bragging rights.
            </p>
          </div>
        </aside>
      </div>
      <footer className="clubFooter">
        <span>Chips With Chai</span>
        <p>A little chai. A little competition.</p>
        <small>Private rooms · Play chips only</small>
      </footer>
    </main>
  );
}
