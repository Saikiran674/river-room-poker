# Chips With Chai

Create a private web room, optionally give it a group name and password, and share its invite link. No installation or account is needed. Play chips have no cash value. Poker and Teen Patti share the room's chip balances and loan system. Other games do not spend chips.

## Game night

The host selects Games between rounds and proposes a switch. A majority of online players must agree. Room code, chat, reactions and media stay connected. The first eligible seats play up to each game's limit, with others watching. Sit out before starting to rotate in friends. The host can end a non-chip round without scoring. Leaving abandons such a round. In Teen Patti leaving packs your hand. The host can remove offline players after a minute.

- Ind Business is a property trading game for two to six players on a 36-square board of Indian cities. It uses its own game money, not play chips. The dice total picks the line on Chance and Community Fund. Players buy, build, trade and mortgage. The bank starts with ₹10,00,000, and cash plus vault always adds up to that. It lends up to ₹5,000 at 10% interest each time the borrower passes Start. Everyone can see each player's cash and tiles. The host picks 15, 25 or 40 rounds, or play until one is left. Quiet players are played for when their time runs out. Rules live in `app/night/business.mjs`, tests in `render/business.test.mjs`, and photo credits in `app/night/business-photos.mjs`.
- Ludo supports two to four players. Six starts a pawn. Stars and starts are safe. Capturing or finishing earns another roll. No blockades.
- Indian Rummy supports two to six players with two decks, printed jokers and cut-rank wild cards. First valid declaration wins. Runs must include a natural card. There is no points penalty for a failed declaration.
- Teen Patti supports two to ten players. House rules allow blind or seen play, doubling, packing and a two-player show. No sideshows. Highest sequence is AKQ, then A23. A zero balance, 40 plays or a pot of 100 boots triggers showdown.
- Cricket uses a WebGL 2 stadium and two human players. Select overs and wickets before starting. Aim the delivery on the pitch pad and set pace and spin. The batter chooses direction and drive or loft, then taps the field or presses Space as the ball reaches the gold line. The server computes runs, catches and wickets, with automated fielding and running. Swing timing is measured on the client for latency tolerance and is intended for casual games.
- Texas Hold’em keeps the original blind, timer and lending rules.
- Mafia starts at five players. Night actions and day votes are private. Ties eliminate nobody. Silence at night and after elimination is by agreement.
- Draw & Guess sends strokes when lifted. Dumb Charades uses optional camera. Filmi Trivia, Two Truths & a Lie, Truth or Dare and Most Likely To run one prompt per round.

Join voice to enable the optional camera. WebRTC is preferred. After a failed direct connection, encrypted voice and low-frame-rate camera previews can travel through the server. Camera previews use a separate slot in the existing voice buffer. The camera is off by default. Voice and camera require HTTPS or localhost.

Scores includes the last 80 room results. My groups stores recent rooms, group rosters, nickname-based standings and up to 300 results on this browser. Reuse the same group name for a new night. Guest profiles and groups are browser-local. Signed-in players have server-backed profiles and groups. A room password is separate from the invite URL. Keep links and passwords private.

## Local development

Use Node.js 24. The Worker uses a D1 binding named `DB`. SQL migrations are in `drizzle/`. Run `node test.mjs` to check gameplay and table rules.

With the Sites plugin, use its setup, install, build, and publish workflow. For standalone development, run these commands from the project root.

```sh
npm run install:ci
npm run dev
```

Run `npm run build` to produce `dist/server/index.js` and copy the hosting manifest into `dist/.openai/`. Run `npm start` to serve the built Worker locally. Edit `.openai/hosting.json` in source when configuring the Site.

## Deploy on Render

1. In the Render dashboard, choose **New > Blueprint**.
2. Connect GitHub and grant Render access to this private repository.
3. Choose the main branch and the root render.yaml file. Review the free web service and deploy.
4. Open the assigned HTTPS address and create a new table. Use the invite link from that deployment.

By default the Render service runs one Node.js 24 process with in-memory SQLite. Tables, chat, and chip balances disappear on sleep, restart, or redeploy. This deployment is independent of the Cloudflare site. For persistence, attach a persistent disk on a compatible paid plan and set POKER_DB_PATH to a file on the mount, such as /var/data/poker.sqlite for a disk mounted at /var/data. Alternatively set DATABASE_URL to a PostgreSQL connection string. The service creates rooms and voice_frames on startup. Changing databases starts a separate room store. No database is provisioned by the blueprint. Keep one instance. Socket.IO signals clients to refresh, with HTTP polling as fallback. Game data always comes from per-player views.

Run node night.test.mjs for all the additional game rules, privacy and voting tests.

To run the Render version locally, use Node.js 24 and run the following from the repository root.

```sh
npm ci --include=dev
node test.mjs
npm run build:render
npm run start:render
```

Open http://localhost:10000. The server uses PORT when supplied and exposes /healthz.

## Optional AI banter on Render

In the Render web service, open **Environment** and add a server variable named `OPENAI_API_KEY` with a project key. Never commit the key or use a client-side Vite variable. Save and deploy between games. Without a key, classic captions remain available and the AI selector stays hidden.

When creating a table, choose **AI banter** and select Friendly, Savage or No Mercy. Off uses local captions. With a key configured, **any visitor who creates a table can enable paid calls on your account**. Set `OPENAI_DAILY_LIMIT` to 0 to disable AI. The default is 100 attempts per UTC day, with at most 6 per rolling minute across the server. Counters are in memory and reset on process restart. They do not enforce a billing cap.

The Render server makes at most one OpenAI Responses API request per completed AI-enabled winning round using GPT-4.1 mini with storage disabled. Chai Mama supports English, Hinglish and Telugu. For new games it sends game type, counts, recent game types, score or pot where relevant and previous generated lines. It may suggest another game for the group. No drawings, statements, guesses or camera images are included. For Poker it sends public board and winning cards, anonymous betting and timing information, up to eight previous hand summaries and five prior generated caption pairs. It substitutes nicknames locally and excludes room codes, session identifiers, chat, voice, private loan records and hidden cards. The game shows local captions immediately and replaces them for everyone when the response arrives. Failed requests, timeouts and limit hits keep the local lines.

Run `node render/commentary.test.mjs` to test with a mock provider. No API account or paid requests are required.

## Player accounts on Render

Guest rooms still work without auth configuration. For a new Supabase project apply render/supabase-base.sql, render/accounts.sql and render/supabase-access.sql in order as a single migration. They create private account tables and server-only room tables. Grant the chai_app role login with a securely generated password. Use its session pooler URI with TLS as DATABASE_URL on Render, then set CHAI_MIGRATED=true, SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY. Use the project publishable key only. Keep the database password out of Git. Never supply the service role key to a browser.

Set the Supabase Auth site URL to the canonical game site. Verify a dedicated sending subdomain with an SMTP provider and configure custom SMTP before opening public registration. Include {{ .Token }} in both Confirm signup and Magic link email templates. A player can sign in with an email code and set a password under Profile. A fresh code allows recovery. Turn on AUTH_PHONE or AUTH_GOOGLE only after configuring the respective providers, redirect allowlist and applicable SMS limits. Set CHAI_ADMIN_ID to the verified owner's Supabase Auth UUID after signup. No account is automatically made admin.

Signed-in players have one permanent username. The game server uses Supabase Auth to verify bearer tokens, caches verification for up to 20 seconds and saves results in the same transaction as match completion. Account records stay separate from guest browser history. Stars and badges are computed from completed games. Play chips stay room-specific. Voice and camera fallback frames use the existing rolling encrypted buffer. Account chat messages persist in PostgreSQL.

Run node render/accounts.test.mjs for local database, authorization, privacy and scoring tests with PGlite and a fake identity provider. The suite does not contact production.

## Summit Run snowboarding

Snowboarding is available in the lounge for 1–6 riders, including solo practice with Chintu. A/D or arrows carve, S/down brakes, Space/up jumps and X spins in the air. Touch buttons support simultaneous steering and jumping. Finish the 1.8 km course within 120 seconds; the fastest completed run wins. Style points and wipeouts are shown separately in the persistent results overlay.

The original procedural Three.js scene is lazy loaded, with instanced fir trees, merged rider meshes, capped pixel ratio, snow trails and spray. Gameplay uses fixed 50 ms steps shared by browser prediction and server replay. Clients submit bounded controls rather than distances or scores. Late joins watch the current round and can ride the next. This is a stylized browser game, not a reproduction of the reference video's photorealistic assets.

Run `node render/snow.test.mjs` for movement, jump edges, collisions, bot completion, replay validation, retry safety, persisted two-player rounds and winner selection. It is also included in `npm run test:games`.

## Big Wave surfing

Big Wave is available in the lounge for 1–6 surfers. Everyone shares one wave for 90 seconds and the highest score wins. The host picks from five waves. Losing three boards locks a surfer's score and leaves them watching. Leaving does not end the heat for the others. A heat fills the page; the Room button brings back voice, chat and the host's controls. Choosing Solo tour opens `/bigwave/index.html` on its own, with computer rivals and progress saved in the browser.

The game is a self-contained WebGL 2 page in `public/bigwave/` with no build step. In a room `app/night/Surf.tsx` shows it in a same-origin frame and exchanges messages with `heat.js`.

- `app/night/surf.mjs` holds the heat rules. The sea is derived from the round's seed and clock, so every browser sees the same swell, whitewater and islands. Floats and sharks are personal to each surfer.
- Live positions are relayed over Socket.IO to the room, about 12 times a second, and never stored. Without Socket.IO, scores still work but friends are not drawn.
- Surfing is simulated in the browser. The server bounds scores, time and boards but does not replay the ride, so results are intended for casual games.
- `levels.js` holds the waves and solo rivals. `shaders.js`, `models.js` and `game.js` hold the graphics, meshes and solo rules.
- `assets/` holds pre-rendered sky, cliffs, foam and spray, made for this game. The surfer is derived from MakeHuman base assets (CC0). Art is cached for 30 days, so raise the `?v=` number in `index.html` and `game.js` when changing it.

Run `node render/surf.test.mjs` for heats, score limits, leaving, ties and timeouts.

## LFG night racing

LFG is available in the lounge for 1–6 racers, or against Chintu at three difficulty levels. Everyone drives the same coast road. The race starts with 45 seconds on the clock and each of the eight gates adds 10. The first home wins. If nobody makes it, whoever got furthest wins. Running out of time or leaving does not end the race for the others. A race fills the page; the Room button brings back voice, chat and the host's controls.

The game is a self-contained WebGL 2 page in `public/lfg/` with no build step. In a room `app/night/Lfg.tsx` shows it in a same-origin frame and exchanges messages with it. `/lfg/index.html` on its own is a time trial that keeps the best result in the browser.

- `app/night/lfg.mjs` holds the race rules. Its road length and gate positions must match `PLAN` and `GATES` in the page; the test checks this.
- Chintu's whole race is a timetable made by the server at the start, so the car can be drawn smoothly and its finish is known in advance.
- Live positions use the same Socket.IO relay as Big Wave and are never stored. Without Socket.IO, results still work but friends' cars do not move.
- Driving is simulated in the browser. The server bounds distance, speed and time but does not replay the drive, so results are intended for casual games.
- Sound starts from a tap. On iPhones the page asks for media playback, because Web Audio is otherwise muted by the ring/silent switch.
- Three.js is stored beside the page with its version in the file name, because browsers cache it for 30 days.

Run `node render/lfg.test.mjs` for the road, limits, leaving, ties, timeouts and Chintu.
