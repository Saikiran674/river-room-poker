# Chips With Chai

Create a private web room, optionally give it a group name and password, and share its invite link. No installation or account is needed. Play chips have no cash value. Poker and Teen Patti share the room's chip balances and loan system. Other games do not spend chips.

## Game night

The host selects Games between rounds and proposes a switch. A majority of online players must agree. Room code, chat, reactions and media stay connected. The first eligible seats play up to each game's limit, with others watching. Sit out before starting to rotate in friends. The host can end a non-chip round without scoring. Leaving abandons such a round. In Teen Patti leaving packs your hand. The host can remove offline players after a minute.

- Ludo supports two to four players. Six starts a pawn. Stars and starts are safe. Capturing or finishing earns another roll. No blockades.
- Indian Rummy supports two to six players with two decks, printed jokers and cut-rank wild cards. First valid declaration wins. Runs must include a natural card. There is no points penalty for a failed declaration.
- Teen Patti supports two to ten players. House rules allow blind or seen play, doubling, packing and a two-player show. No sideshows. Highest sequence is AKQ, then A23. A zero balance, 40 plays or a pot of 100 boots triggers showdown.
- Cricket uses a WebGL 2 stadium and two human players. Select overs and wickets before starting. Aim the delivery on the pitch pad and set pace and spin. The batter chooses direction and drive or loft, then taps the field or presses Space as the ball reaches the gold line. The server computes runs, catches and wickets, with automated fielding and running. Swing timing is measured on the client for latency tolerance and is intended for casual games.
- Texas Hold’em keeps the original blind, timer and lending rules.
- Mafia starts at five players. Night actions and day votes are private. Ties eliminate nobody. Silence at night and after elimination is by agreement.
- Draw & Guess sends strokes when lifted. Dumb Charades uses optional camera. Filmi Trivia, Two Truths & a Lie, Truth or Dare and Most Likely To run one prompt per round.

Join voice to enable the optional camera. WebRTC is preferred. After a failed direct connection, encrypted voice and low-frame-rate camera previews can travel through the server. Camera previews use a separate slot in the existing voice buffer. The camera is off by default. Voice and camera require HTTPS or localhost.

Scores includes the last 80 room results. My groups stores recent rooms, group rosters, nickname-based standings and up to 300 results on this browser. Reuse the same group name for a new night. Profiles and groups are browser-local, with no cross-device account sync. A room password is separate from the invite URL. Keep links and passwords private.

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
