import { execFile, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { promisify } from 'node:util';
import records from '../../canopy-city-bridge/scripts/creator-records.js';
import { signedCatalogId } from '../../canopy-city-bridge/scripts/office-projects.mjs';
import { LANDMARKS, LOTS_PER_CULDESAC } from '../js/project-campus.js';
import { PROJECT_MURALS } from '../js/site-identities.js';
import { featuredEdition } from '../js/version-mints.js';
import { isDeliveredVersion, mintArtworkPath } from '../js/progress-feed.js';
import { defaultNeighborhood, starterDesign } from '../js/block-design.js';
import { streetTint } from '../js/streets.js';
import { designExists, issueStarter, readDesign } from './city-blocks.mjs';
import { extendAddresses, readBook, writeBook } from './city-addresses.mjs';

const relay = createRequire(new URL('../../../DecentCanopy/relay/package.json', import.meta.url));
const { verifyMessage } = relay('ethers');
const run = promisify(execFile);
const bridge = new URL('../../canopy-city-bridge/', import.meta.url);
const REFRESH_MS = 60_000;

// Every verified Canopy creator gets a street. Each read is pinned to one Canopy commit.
async function liveCanopy(known) {
  const { stdout } = await run('git', ['ls-remote', 'https://github.com/TheJollyLaMa/DecentCanopy.git', 'refs/heads/main'],
    { timeout: 10_000 });
  const commit = stdout.split(/\s/)[0];
  if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error('Canopy main not found');
  if (commit === known) return null;
  const read = async file => {
    const response = await fetch(`https://raw.githubusercontent.com/TheJollyLaMa/DecentCanopy/${commit}/data/${file}.json`,
      { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`${file}.json HTTP ${response.status}`);
    return response.json();
  };
  const [index, map] = await Promise.all([read('decent-creators'), read('agency-map')]);
  return { commit, index, catalog: map.projects };
}
function localCanopy() {
  const git = args => execFileSync('git', args, { cwd: bridge, encoding: 'utf8' });
  const read = file => JSON.parse(git(['show', `origin/main:data/${file}.json`]));
  return { commit: git(['rev-parse', 'origin/main']).trim(), index: read('decent-creators'), catalog: read('agency-map').projects };
}

const progress = JSON.parse(readFileSync(new URL('../data/progress.json', import.meta.url)));
const published = new Set(execFileSync('git', ['ls-tree', '-r', '--name-only', 'origin/main', 'blocks', 'neighborhoods'],
  { cwd: new URL('../', import.meta.url), encoding: 'utf8' }).split('\n'));

function project(record, catalog, { name, key, description, image, repositories, website }) {
  const catalogId = signedCatalogId(record.wallet, key);
  const repository = catalog.find(item => catalogId && item.id === catalogId)?.repo ||
    repositories?.[0]?.slice('https://github.com/'.length) || '';
  const landmark = LANDMARKS.find(item => item.repository.toLowerCase() === repository.toLowerCase());
  const observation = progress.repositories.find(item => item.repository.toLowerCase() === repository.toLowerCase());
  const evidence = observation?.state === 'available' ? {
    repository: observation.repository, structures: observation.structures, codeBytes: observation.codeBytes,
    versions: observation.versions.filter(version => isDeliveredVersion(version, observation.repository)).map(({ tag }) => ({ tag }))
  } : null;
  const version = evidence && featuredEdition({ project: { repository: evidence.repository } }, progress);
  const edition = version && { token: version.tokenId, image: mintArtworkPath(version.storefront, 'front'), receipt: version.evidenceUrl };
  return { id: records.projectId(record.wallet, key), key, name, description, image: records.publicArtwork(image),
    website: website ? records.publicArtwork(website) : '', edition,
    banner: records.projectBanner(record, key) || (catalogId === 'decent-canopy' ? '' : PROJECT_MURALS[observation?.repository]?.url),
    repository: observation?.repository || repository, form: landmark?.form, color: landmark?.color, evidence };
}

const warned = new Set();
function assetRoutes(streets) {
  const assets = new Map();
  for (const { edition, banner } of streets.flatMap(street => street.projects)) {
    const image = edition && new URL(`../${edition.image}`, import.meta.url);
    if (image && existsSync(image)) assets.set(`/${edition.image}`, ['image/png', readFileSync(image)]);
    else if (edition) {
      if (!warned.has(edition.token)) console.warn(`Supporter #${edition.token}: run node scripts/cache-mint-art.mjs for the artwork.`);
      warned.add(edition.token);
      edition.image = null;
    }
    const mural = banner?.startsWith('assets/ens-projects/') && new URL(`../${banner}`, import.meta.url);
    if (mural && existsSync(mural)) assets.set(`/${banner}`, ['image/webp', readFileSync(mural)]);
  }
  return assets;
}

function build({ commit, index, catalog }) {
  const { creators } = records.verifyPublicIndex(index, verifyMessage);
  const firstPublished = new Map();
  for (const { wallet, status, updatedAt } of index.publications ?? []) {
    const id = `decent-creator:${wallet}`;
    if (status === 'published' && !(firstPublished.get(id) <= updatedAt)) firstPublished.set(id, updatedAt);
  }
  const streets = creators.map(({ record }) => ({
    id: `decent-creator:${record.wallet}`, name: record.name,
    avatar: records.publicArtwork(record.avatar), header: records.creatorIdentity(record).header,
    projects: record.projects.map(item => project(record, catalog, item))
  }));
  const before = readBook();
  const { book, newcomers } = extendAddresses(before, streets, { firstPublished, exists: designExists });
  if (JSON.stringify(book) !== JSON.stringify(before)) writeBook(book);
  const deeds = new Map(book.streets.map(deed => [deed.id, deed]));
  for (const street of streets) {
    const deed = deeds.get(street.id);
    street.slot = deed.slot;
    for (const item of street.projects) item.slot = deed.projects.find(lot => lot.id === item.id).slot;
    street.projects.sort((a, b) => a.slot - b.slot);
  }
  streets.sort((a, b) => a.slot - b.slot);
  for (const { id, name } of newcomers) console.log(`✦ Welcome to DecentCity: ${name} Street (address ${deeds.get(id).slot})`);
  return { commit, streets, deeds, assets: assetRoutes(streets) };
}

let city, checked = 0, pending, notice = '';
async function refresh() {
  try {
    const live = await liveCanopy(city?.commit);
    if (live) city = build(live);
    notice = '';
  } catch (error) {
    city ??= build(localCanopy());
    notice = `Latest Canopy not loaded (${error.message}). Showing Canopy ${city.commit.slice(0, 7)}.`;
    console.warn(notice);
  }
  checked = Date.now();
}
const current = () => {
  if (Date.now() - checked > REFRESH_MS) pending ??= refresh().finally(() => { pending = null; });
  return pending;
};
await current();

// Read designs on each request so saved edits appear after a browser refresh.
function issued(file, starter) {
  issueStarter(file, starter);
  const design = readDesign(file, published);
  return { ...design, starter: JSON.stringify(design.design) === JSON.stringify(starter) };
}
function designs() {
  const blocks = {}, neighborhoods = {};
  for (const street of city.streets) {
    const deed = city.deeds.get(street.id), tint = streetTint(deed.slot);
    neighborhoods[street.id] = issued(deed.neighborhood, defaultNeighborhood(tint));
    for (const item of street.projects) {
      const lot = deed.projects.find(entry => entry.id === item.id);
      blocks[item.id] = issued(lot.block, starterDesign(item, tint, lot.slot));
    }
  }
  return { blocks, neighborhoods };
}

const routes = new Map([
  ['/', ['text/html', readFileSync(new URL('../city.html', import.meta.url))]],
  ['/city.css', ['text/css', readFileSync(new URL('../css/city.css', import.meta.url))]]
]);
for (const name of ['city', 'streets', 'block-design', 'block-studio', 'neighborhood-studio', 'city-art', 'campus-buildings',
  'project-campus', 'civic-landmarks', 'training-landmark', 'widget-landmarks', 'site-identities', 'ens-publication',
  'canopy-registry', 'revival-plans', 'markdown']) {
  routes.set(`/${name}.js`, ['text/javascript', readFileSync(new URL(`../js/${name}.js`, import.meta.url))]);
}
const host = '127.0.0.1:4187';
createServer(async (request, response) => {
  if (request.headers.host !== host || request.method !== 'GET') return response.writeHead(404).end();
  const path = request.url.split('?')[0];
  if (path === '/pilot') {
    try {
      await current();
      const body = { streets: city.streets, ...designs(), capacity: LOTS_PER_CULDESAC, canopy: city.commit, notice };
      response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      return response.end(JSON.stringify(body));
    } catch (error) {
      console.error(error);
      return response.writeHead(500).end('Cannot read City design files. Check the preview terminal.');
    }
  }
  const route = routes.get(path) ?? city.assets.get(path);
  if (!route) return response.writeHead(404).end();
  response.writeHead(200, { 'Content-Type': `${route[0]}; charset=utf-8`, 'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'self'; script-src 'self' https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js 'sha256-ZWs/t4erEoaGsko5vJrpwrTHyqvRy5HG9mbgV8M3pAs='; img-src 'self' https://gateway.pinata.cloud https://ipfs.io https://thejollylama.github.io https://euc.li; frame-ancestors 'none'; base-uri 'none'" });
  response.end(route[1]);
}).listen(4187, '127.0.0.1', () => console.log(`Private City study: http://${host}/ · Canopy ${city.commit.slice(0, 7)}`));
