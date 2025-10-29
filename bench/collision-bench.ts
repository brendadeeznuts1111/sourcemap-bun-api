#!/usr/bin/env bun

import { hash } from "bun";
import { randomBytes } from "crypto";

const COUNT = 1_000_000;          // adjustable
const SEED  = 42;                 // deterministic

const seenRapid = new Set<bigint>();
const seenSha   = new Set<string>();
let rapidColl = 0, shaColl = 0;

console.time("rapidhash");
for (let i = 0; i < COUNT; i++) {
  const buf = randomBytes(64);    // typical source-map slice
  const h   = hash.rapidhash(buf);
  if (seenRapid.has(h)) rapidColl++;
  seenRapid.add(h);
}
console.timeEnd("rapidhash");

console.time("sha256");
for (let i = 0; i < COUNT; i++) {
  const buf = randomBytes(64);
  const h   = Bun.CryptoHasher.hash("sha256", buf);
  if (seenSha.has(h)) shaColl++;
  seenSha.add(h);
}
console.timeEnd("sha256");

console.table({
  rapidhash: { collisions: rapidColl, rate: rapidColl / COUNT },
  sha256:    { collisions: shaColl,   rate: shaColl   / COUNT },
});
