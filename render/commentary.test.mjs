import assert from "node:assert/strict";
import { openDatabase } from "./database.mjs";
import { createCommentary } from "./commentary.mjs";
const db = openDatabase(),
  requests = [],
  release = [];
await db
  .prepare(
    "CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY,data TEXT,rev INTEGER DEFAULT 0,updated INTEGER)",
  )
  .run();
const comment = createCommentary(
  { OPENAI_API_KEY: "mock", OPENAI_DAILY_LIMIT: "3" },
  async (url, opts) => {
    assert.equal(url, "https://api.openai.com/v1/responses");
    const body = JSON.parse(opts.body);
    assert(body.instructions.includes("English only"));
    assert.equal(body.store, false);
    assert(body.text.format.strict);
    assert.equal(body.text.format.schema.required.length, 1);
    requests.push(JSON.parse(body.input));
    return new Promise((resolve) => release.push(resolve));
  },
);
assert.equal(createCommentary({}), undefined);
function fixture(id) {
  return {
    mode: "rummy",
    hand: 0,
    banter: "Savage",
    ps: [{ id: "private-id", cards: ["As", "Kd"] }],
    chat: [{ text: "private-chat" }],
    round: {
      id,
      kind: "rummy",
      names: ["Nickname A", "Nickname B"],
      winners: [0],
      done: true,
      commentary: {
        at: id,
        pendingAI: true,
        winners: [{ name: "Nickname A" }],
        roast: { name: "Nickname B", line: "Fallback" },
        praise: "Well played",
      },
    },
  };
}
const save = async (g) =>
  db
    .prepare("INSERT OR REPLACE INTO rooms(code,data,rev) VALUES(?,?,0)")
    .bind("TEST", JSON.stringify(g))
    .run();
const load = async () =>
  JSON.parse(
    (
      await db
        .prepare("SELECT data FROM rooms WHERE code=?")
        .bind("TEST")
        .first()
    ).data,
  );
function complete(line) {
  release.shift()(
    Response.json({
      status: "completed",
      output: [
        {
          type: "message",
          content: [
            { type: "output_text", text: JSON.stringify({ roast: line }) },
          ],
        },
      ],
    }),
  );
}
let g = fixture(1);
await save(g);
let job = comment(db, "TEST", g);
while (!release.length) await new Promise((r) => setTimeout(r, 1));
for (const hidden of ["private-id", "private-chat", "Nickname", "As", "Kd"])
  assert(!JSON.stringify(requests[0]).includes(hidden));
complete("Your cards found a better home with {winner}.");
await job;
let result = await load();
assert(result.round.commentary.ai);
assert(result.round.commentary.roast.line.includes("Nickname A"));
assert(!result.round.commentary.pendingAI);
g = fixture(2);
await save(g);
job = comment(db, "TEST", g);
while (!release.length) await new Promise((r) => setTimeout(r, 1));
await save(fixture(3));
complete("Late response");
await job;
assert(
  !(await load()).round.commentary.ai,
  "A late response cannot overwrite a later round",
);
g = fixture(4);
await save(g);
job = comment(db, "TEST", g);
while (!release.length) await new Promise((r) => setTimeout(r, 1));
release.shift()(new Response("Unavailable", { status: 503 }));
await job;
result = await load();
assert(!result.round.commentary.pendingAI && !result.round.commentary.ai);
assert.equal(result.round.commentary.roast.line, "Fallback");
g = fixture(5);
await save(g);
await comment(db, "TEST", g);
assert.equal(requests.length, 3);
assert(!(await load()).round.commentary.pendingAI);
await comment(db, "TEST", { mode: "poker", award: { at: 6 } });
assert.equal(requests.length, 3);
assert.equal(comment.live, undefined);
console.log(
  "Non-poker AI privacy, fallback, request limit and late-response protection passed; poker excluded",
);
