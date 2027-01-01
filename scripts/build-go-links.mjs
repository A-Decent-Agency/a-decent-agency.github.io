// Daily and on Canopy dispatch: every verified Canopy creator and project gets a static /go/ short link.
// Usage: node scripts/build-go-links.mjs [path-or-URL of decent-creators.json]
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { verifyMessage } from 'ethers';
import records from './vendor/canopy/creator-records.cjs';
import { CANOPY_REPO } from './canopy-city-data.mjs';
import { buildGoLinks, renderDirectory } from './go-links.mjs';

const GO = fileURLToPath(new URL('../go', import.meta.url)), NEXT = `${GO}.next`;

// The same file Canopy serves at /DecentCanopy/data/decent-creators.json, pinned to one commit so a dispatch never reads a stale Pages cache.
async function source(argument) {
  if (argument && !/^https:\/\//.test(argument)) return { label: argument, index: JSON.parse(readFileSync(argument, 'utf8')) };
  let url = argument, label = argument;
  if (!url) {
    const { stdout } = await promisify(execFile)('git', ['ls-remote', CANOPY_REPO, 'refs/heads/main'], { timeout: 20_000 });
    const commit = stdout.split(/\s/)[0];
    if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error('Canopy main not found');
    url = `https://raw.githubusercontent.com/TheJollyLaMa/DecentCanopy/${commit}/data/decent-creators.json`;
    label = `Canopy ${commit.slice(0, 7)}`;
  }
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`decent-creators.json HTTP ${response.status}`);
  return { label, index: await response.json() };
}

const { label, index } = await source(process.argv[2]);
// Fails closed: one unverifiable record stops the run and the committed pages stay as they were.
const { creators } = records.verifyPublicIndex(index, verifyMessage);
const manifestPath = `${GO}/index.json`;
const previous = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : null;
const { manifest, pages } = buildGoLinks({
  creators: creators.map(({ entry, record }) => ({ record, publishedAt: entry.publishedAt })), publications: index.publications, previous
});

rmSync(NEXT, { recursive: true, force: true });
for (const { path, html } of pages) {
  mkdirSync(dirname(`${NEXT}/${path}`), { recursive: true });
  writeFileSync(`${NEXT}/${path}`, html);
}
mkdirSync(NEXT, { recursive: true });
writeFileSync(`${NEXT}/index.json`, `${JSON.stringify(manifest, null, 2)}\n`);
writeFileSync(`${NEXT}/index.html`, renderDirectory(manifest));
rmSync(GO, { recursive: true, force: true });
renameSync(NEXT, GO);
console.log(`Go links from ${label}: ${manifest.links.length} links.`);
for (const { slug } of manifest.links) console.log(`  /go/${slug}/`);
