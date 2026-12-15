# Chips With Chai Poker

Multiplayer Texas Hold’em for friends using play chips. Create a table, set the starting stack and turn timer, then share the invite link. Players can chat, use voice and reactions, and lend chips by mutual agreement.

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

The Render service runs one Node.js 24 process with in-memory SQLite. Tables, chat, and chip balances disappear on sleep, restart, or redeploy. This deployment is independent of the Cloudflare site. For persistence, attach a persistent disk on a compatible paid plan and set POKER_DB_PATH to a file on the mount, such as /var/data/poker.sqlite for a disk mounted at /var/data. Keep the service at one instance.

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

The Render server makes at most one OpenAI Responses API request per completed AI-enabled hand using GPT-4.1 mini with storage disabled. It sends public board and winning cards, anonymous betting and timing information, up to eight previous hand summaries and five prior generated caption pairs. It substitutes nicknames locally and excludes room codes, session identifiers, chat, voice, private loan records and hidden cards. The game shows local captions immediately and replaces them for everyone when the response arrives. Failed requests, timeouts and limit hits keep the local lines.

Run `node render/commentary.test.mjs` to test with a mock provider. No API account or paid requests are required.
