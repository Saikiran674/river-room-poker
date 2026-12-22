import assert from "node:assert/strict";
import { room, move, view, score } from "../app/game.mjs";
import { handleRequest } from "../app/api/handler.ts";
import { openDatabase } from "./database.mjs";
const cards = (s) => s.split(" ");
for (const [a, b] of [
  ["Ah Ad Ks Qc 9h", "As Ac Kh Qd 8h"], // Last pair kicker
  ["Ah Ad Ks Qc 9h", "As Ac Kh Jd Th"], // Second kicker
  ["Ah Ad Ks Kc 2h", "As Ac Qh Qd Kh"], // Lower pair precedes kicker
  ["9h 9d 9s Ac Ad", "8h 8d 8s Ah As"], // Full house trips
  ["Ah Jh 9h 6h 3h", "Ad Jd 9d 6d 2d"], // Fifth flush card
  ["9h 9d 9s 9c Ah", "8h 8d 8s 8c As"],
  ["Ah 2d 3s 4c 6h", "Kh Qd Js 9c 8h"], // High card
])
  assert(score(cards(a)) > score(cards(b)), a + " beats " + b);
assert.equal(
  score(cards("Ah Kd Qs Jc Th 2c 3c")),
  score(cards("As Kh Qd Jh Tc 9d 8d")),
  "Extra cards do not break a straight tie",
);
assert(
  score(cards("2h 3d 4s 5c 6h")) > score(cards("Ah 2d 3s 4c 5h")),
  "Wheel is five high",
);
function showdown(hands, board, totals = hands.map(() => 10), folds = []) {
  const g = room();
  hands.forEach((_, i) =>
    move(g, "p" + i, { type: "join", name: "Player " + i, gender: "Male" }),
  );
  move(g, "p0", { type: "deal", seq: g.seq });
  g.board = cards(board);
  g.price = 0;
  g.turn = hands.findIndex((_, i) => !folds.includes(i));
  g.ps.forEach((p, i) =>
    Object.assign(p, {
      cards: cards(hands[i]),
      stack: 1000 - totals[i],
      total: totals[i],
      bet: 0,
      at: null,
      fold: folds.includes(i),
    }),
  );
  for (let i = 0; g.turn >= 0 && i < 20; i++)
    move(g, "p" + g.turn, { type: "call", seq: g.seq });
  assert.equal(g.turn, -1);
  assert.equal(
    g.ps.reduce((n, p) => n + p.stack, 0),
    hands.length * 1000,
  );
  return g;
}
const tie = showdown(["2c 3d", "4c 5d", "6c 7d"], "Ah Kh Qh Jh Th");
assert.equal(tie.award.winners.length, 3);
assert(tie.award.winners.every((w) => w.amount === 10));
assert.equal(tie.award.pots[0].winners.length, 3);
for (let i = 0; i < 3; i++)
  assert(view(tie, "p" + i).ps.every((p) => !p.cards.includes("?")));
const odd = showdown(
  ["2c 3d", "4c 5d", "6c 7d"],
  "Ah Kh Qh Jh Th",
  [1, 1, 1],
  [2],
);
assert.deepEqual(
  odd.award.winners.map((w) => w.amount).sort(),
  [1, 2],
  "Odd chip is conserved",
);
for (let i = 0; i < 3; i++) move(tie, "p" + i, { type: "deal", seq: tie.seq });
assert(tie.turn >= 0);
assert.equal(view(tie, "p0").award, null);
assert(
  view(tie, "p0")
    .ps.slice(1)
    .every((p) => p.cards.every((c) => c === "?")),
  "Next hand is private again",
);
const kicker = showdown(["As Qd", "Ac Jd"], "Ah Ks 9c 4d 2h");
assert.deepEqual(
  kicker.award.winners.map((w) => w.name),
  ["Player 0"],
);
assert.equal(kicker.award.revealed[1].hand, "One Pair");
const side = showdown(
  ["As Ad", "Ks Kd", "Qs Qd"],
  "2h 3c 7d 8s Jh",
  [10, 20, 20],
);
assert.deepEqual(
  side.award.winners.map((w) => [w.name, w.amount]),
  [
    ["Player 0", 30],
    ["Player 1", 20],
  ],
);
assert.deepEqual(
  side.award.pots.map((p) => p.amount),
  [30, 20],
);
const folded = showdown(
  ["As Ad", "Ks Kd", "Qs Qd"],
  "2h 3c 7d 8s Jh",
  [10, 10, 10],
  [0],
);
assert.deepEqual(
  folded.award.winners.map((w) => w.name),
  ["Player 1"],
);
assert(view(folded, "p1").award.revealed[0].folded);
assert.deepEqual(view(folded, "p1").ps[0].cards, ["As", "Ad"]);
const live = room();
for (let i = 0; i < 3; i++)
  move(live, "p" + i, { type: "join", name: "P" + i, gender: "Male" });
move(live, "p0", { type: "deal", seq: live.seq });
move(live, "p" + live.turn, { type: "fold", seq: live.seq });
assert(live.turn >= 0);
assert.equal(view(live, "p0").award, null);
assert(
  view(live, "p0")
    .ps.slice(1)
    .every((p) => p.cards.every((c) => c === "?")),
);
while (live.turn >= 0)
  move(live, "p" + live.turn, { type: "fold", seq: live.seq });
assert(!live.show);
assert(
  view(live, "p0").ps.every((p) => !p.cards.includes("?")),
  "Fold-win reveals all cards only after completion",
);
// Even persisted rooms with AI enabled must not dispatch a poker comment.
const db = openDatabase();
let calls = 0;
const comment = async () => {
  calls++;
};
const ids = [crypto.randomUUID(), crypto.randomUUID()];
const api = async (i, a) =>
  (
    await handleRequest(
      { json: () => ({ id: ids[i], seq: 0, ...a }) },
      db,
      comment,
    )
  ).json();
let g = await api(0, {
  type: "create",
  name: "A",
  gender: "Male",
  banter: "Savage",
});
const code = g.code;
assert.equal(g.banter, null);
await api(1, { type: "join", code, name: "B", gender: "Male" });
const row = await db
  .prepare("SELECT data FROM rooms WHERE code=?")
  .bind(code)
  .first();
const old = JSON.parse(row.data);
old.banter = "Savage";
await db
  .prepare("UPDATE rooms SET data=? WHERE code=?")
  .bind(JSON.stringify(old), code)
  .run();
g = await api(0, { type: "deal", code });
g = await api(g.turn, { type: "fold", code, seq: g.seq });
assert(g.award && !g.award.pendingAI);
assert.equal(calls, 0);
console.log(
  "Poker kickers, shared winners, side pots, folded-card reveal, live privacy and AI suppression passed",
);
