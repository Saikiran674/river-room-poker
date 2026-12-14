# River Room Poker

Multiplayer Texas Hold’em for friends using play chips. Create a table, set the starting stack and turn timer, then share the invite link. Players can chat, use voice and reactions, and lend chips by mutual agreement.

## Local development

Use Node.js 24. The Worker uses a D1 binding named `DB`. SQL migrations are in `drizzle/`. Run `node test.mjs` to check gameplay and table rules.

With the Sites plugin, use its setup, install, build, and publish workflow. For standalone development, run these commands from the project root.

```sh
npm run install:ci
npm run dev
```

Run `npm run build` to produce `dist/server/index.js` and copy the hosting manifest into `dist/.openai/`. Run `npm start` to serve the built Worker locally. Edit `.openai/hosting.json` in source when configuring the Site.
