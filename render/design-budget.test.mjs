// Run after npm run build:render. Budgets apply to the browser entry, not lazy games.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
const root = new URL("../dist/render/", import.meta.url);
const assets = readdirSync(new URL("assets/", root));
for (const [pattern, limit, label] of [
  [/^index-.+\.js$/, 155 * 1024, "Main JS"],
  [/^index-.+\.css$/, 24 * 1024, "Shared CSS"],
  [/^ClubHub-.+\.js$/, 8 * 1024, "Lazy club lobby"],
]) {
  const files = assets.filter((x) => pattern.test(x));
  assert.equal(files.length, 1, `Expected one ${label} bundle`);
  const size = gzipSync(
    readFileSync(new URL("assets/" + files[0], root)),
  ).length;
  assert(size <= limit, `${label}: ${size} exceeds ${limit} gzip bytes`);
  console.log(`${label}: ${(size / 1024).toFixed(1)} KiB gzip`);
}
for (const image of ["poker.webp", "pool.webp"]) {
  assert(
    statSync(new URL("club/" + image, root)).size < 60 * 1024,
    `${image} exceeds 60 KiB`,
  );
}
console.log("Design bundle and image budgets passed");
