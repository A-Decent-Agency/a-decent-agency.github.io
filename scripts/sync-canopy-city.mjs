// Hourly: verify every published Canopy creator and give newcomers an island in the Office City layer.
import { execFile } from 'node:child_process';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { verifyMessage } from 'ethers';
import records from './vendor/canopy/creator-records.cjs';
import { defaultNeighborhood, starterDesign } from '../js/block-design.js';
import { streetTint } from '../js/streets.js';
import { designExists, issueStarter } from './city-blocks.mjs';
import { readBook, writeBook } from './city-addresses.mjs';
import { CANOPY_REPO, HOST, canopyStreets, fetchCanopy, officeSnapshot } from './canopy-city-data.mjs';

const SNAPSHOT = new URL('../data/canopy-city.json', import.meta.url);
const { stdout } = await promisify(execFile)('git', ['ls-remote', CANOPY_REPO, 'refs/heads/main'], { timeout: 20_000 });
const canopy = await fetchCanopy(stdout.split(/\s/)[0]);
const progress = JSON.parse(readFileSync(new URL('../data/progress.json', import.meta.url), 'utf8'));
const before = readBook();
const { streets, book, newcomers, deeds } = canopyStreets({ records, verifyMessage, progress, ...canopy, book: before, exists: designExists });
if (JSON.stringify(book) !== JSON.stringify(before)) writeBook(book);

// Every address gets a real, editable file. Existing files are never overwritten.
for (const street of streets) {
  const deed = deeds.get(street.id), tint = streetTint(deed.slot);
  if (issueStarter(deed.neighborhood, defaultNeighborhood(tint))) console.log(`Issued ${deed.neighborhood}`);
  for (const item of street.projects) {
    const lot = deed.projects.find(entry => entry.id === item.id);
    if (issueStarter(lot.block, starterDesign(item, tint, lot.slot))) console.log(`Issued ${lot.block}`);
  }
}

// The host's projects already stand on the highway. Keep only their addresses here.
const snapshot = officeSnapshot({ commit: canopy.commit, book, streets: streets.map(street => street.id !== HOST ? street : {
  ...street, projects: street.projects.map(({ id, slot, name, repository }) => ({ id, slot, name, repository }))
}) });
const content = value => JSON.stringify({ ...value, canopy: null });
const previous = existsSync(SNAPSHOT) ? JSON.parse(readFileSync(SNAPSHOT, 'utf8')) : null;
if (!previous || content(previous) !== content(snapshot)) {
  writeFileSync(`${SNAPSHOT.pathname}.tmp`, `${JSON.stringify(snapshot, null, 2)}\n`);
  renameSync(`${SNAPSHOT.pathname}.tmp`, SNAPSHOT);
  console.log(`DecentCity layer: ${snapshot.streets.length} creators from Canopy ${canopy.commit.slice(0, 7)}.`);
} else console.log(`DecentCity layer unchanged at Canopy ${canopy.commit.slice(0, 7)}.`);
for (const { id, name } of newcomers) console.log(`✦ Welcome to DecentCity: ${name} (address ${deeds.get(id).slot})`);
