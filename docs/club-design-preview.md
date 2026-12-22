# Club design preview

Open `/?design=club` to try the lobby and shared game controls. The preference lasts for this browser tab's session, including room links. `/?design=classic` or “Current design” restores the existing interface. The default remains classic pending visual review.

The preview keeps Instrument Serif and DM Sans, forest green, cream and muted brass. Poker, Pool and Big Wave have a featured row with actual game imagery. The remaining catalog is searchable and grouped. Friends, invitations, recent rooms, groups and progression use existing account data. Mobile has a friends shortcut above the games. Room controls share one toolbar, with secondary actions under More; chat, voice, chip loans and reactions remain available.

Poker, Pool and Surfing get the first layout pass. Their engines, scoring, multiplayer messages, account storage and Chintu behavior are unchanged. Non-poker games have a load-error recovery screen. Existing reconnect and persistent result screens remain in use. Hover animations stop after a short preview, when offscreen, on background tabs, and with reduced motion enabled.

## Verification

- `npm run build:render && node render/design-budget.test.mjs`
- `node test.mjs && npm run test:games && node render/commentary.test.mjs`
- With Python Playwright and a Chromium executable: start an isolated server using `PORT=18885 node render/server.mjs`, then run `CHROMIUM_PATH=/path/to/chromium python scripts/club-browser-check.py`.
- Browser check creates disposable local rooms, checks 320/390/844/1280/1440 widths, ten-seat poker, secondary controls, results, offline recovery, pool shooting and Surfing heat entry. Screenshots go to `/tmp/club-*.png` for manual review. It never accepts a production hostname.
- Preview lobby guest cold-load resource budget: 500 KiB compressed. No Three.js or individual game engines should load until a game opens. Build budgets: entry JS 155 KiB gzip, shared CSS 24 KiB gzip, club lobby 8 KiB gzip, each new cover under 60 KiB.

## Review checkpoint and remaining work

Approve the visual direction before making it default. This is the first working design pass, not the completion of every game's visual upgrade. Next passes: richer flagship artwork/motion, consistent secondary-game layouts, and real-device frame-time testing. Laptop 60 fps and phone 30+ fps remain targets, not certified results. Headless software-rendered browser screenshots cannot establish hardware performance. Verify Safari/iPhone safe areas, keyboard and audio permissions on real devices before the default rollout.
