// Round 4 Boost X entry: sanity-check the post list, then hand it over.
//
// The bounty reads POSTS.json straight from the repository, so this
// program's only job is to prove the list is well formed and place an
// identical copy in the output folder. It runs offline, twice, and
// must exit 0 both times with the same bytes written.

import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const inDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const listPath = join(inDir, "POSTS.json");

// https://x.com/<handle>/status/<id>, twitter.com accepted as alias.
const ADDRESS = /^https:\/\/(?:x|twitter)\.com\/([A-Za-z0-9_]+)\/status\/([0-9]+)$/;

function bail(reason: string): never {
  console.error(`POSTS.json rejected: ${reason}`);
  process.exit(1);
}

let parsed: unknown;
try {
  parsed = JSON.parse(readFileSync(listPath, "utf8"));
} catch (err) {
  bail(`unreadable or not JSON (${(err as Error).message})`);
}

if (typeof parsed !== "object" || parsed === null || !("posts" in parsed)) {
  bail('expected an object shaped like {"posts": [...]}');
}

const entries = (parsed as { posts: unknown }).posts;
if (!Array.isArray(entries)) bail('"posts" is not an array');
if (entries.length === 0) bail("the list is empty; name at least one post");
if (entries.length > 4) bail(`at most 4 posts may be entered, got ${entries.length}`);

const authors = new Set<string>();
const ids = new Set<string>();

for (const [i, entry] of entries.entries()) {
  if (typeof entry !== "string") bail(`posts[${i}] is not a string`);
  const hit = ADDRESS.exec(entry);
  if (!hit) bail(`posts[${i}] is not an X post address: ${entry}`);
  if (hit[1].length > 15) bail(`posts[${i}] handle is longer than X allows`);
  authors.add(hit[1].toLowerCase());
  if (ids.has(hit[2])) bail(`posts[${i}] repeats post id ${hit[2]}`);
  ids.add(hit[2]);
}

if (authors.size !== 1) {
  bail(`every post must come from one account, saw: ${[...authors].join(", ")}`);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(listPath, join(outDir, "POSTS.json"));
const [author] = [...authors];
console.log(
  `validated ${entries.length} post(s) by @${author} ` +
    `(ids ${[...ids].join(", ")}); copy written to ${outDir}`,
);
