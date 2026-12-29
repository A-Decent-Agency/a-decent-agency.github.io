import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import records from '../../canopy-city-bridge/scripts/creator-records.js';
import { signedCatalogId } from '../../canopy-city-bridge/scripts/office-projects.mjs';
import { LANDMARKS, LOTS_PER_CULDESAC } from '../js/project-campus.js';
import { PROJECT_MURALS } from '../js/site-identities.js';
import { featuredEdition } from '../js/version-mints.js';
import { isDeliveredVersion, mintArtworkPath } from '../js/progress-feed.js';
import { pilotKeys, readBlock } from './city-blocks.mjs';

const relay = createRequire(new URL('../../../DecentCanopy/relay/package.json', import.meta.url));
const { verifyMessage } = relay('ethers');

// Freeze the private design fixture. New publications must not enroll anyone in City.
const snapshot = '1151e743fd0915e8cb8b2de4a4a31dfc7b8b4d77';
const canopy = file => JSON.parse(execFileSync('git', ['show', `${snapshot}:data/${file}.json`],
  { cwd: new URL('../../canopy-city-bridge/', import.meta.url), encoding: 'utf8' }));
const { creators } = records.verifyPublicIndex(canopy('decent-creators'), verifyMessage);
const catalog = canopy('agency-map').projects;
const progress = JSON.parse(readFileSync(new URL('../data/progress.json', import.meta.url)));
const published = new Set(execFileSync('git', ['ls-tree', '-r', '--name-only', 'origin/main', 'blocks'],
  { cwd: new URL('../', import.meta.url), encoding: 'utf8' }).split('\n'));
const streets = creators.map(({ record }, slot) => ({
  id: `decent-creator:${record.wallet}`, slot, name: record.name,
  avatar: records.publicArtwork(record.avatar), header: records.creatorIdentity(record).header,
  projects: record.projects.map(({ name, key, description, image, repositories, website }, slot) => {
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
    return { id: records.projectId(record.wallet, key), slot, key, name, description, image: records.publicArtwork(image),
      website: website ? records.publicArtwork(website) : '', edition,
      banner: records.projectBanner(record, key) || (catalogId === 'decent-canopy' ? '' : PROJECT_MURALS[observation?.repository]?.url),
      repository: observation?.repository || repository, form: landmark?.form, color: landmark?.color, evidence };
  })
}));
// Only the frozen pilot has hand-drawn designs; project keys are creator-local.
const projects = streets.flatMap(street => street.projects);
const designs = projects.filter(project => pilotKeys.includes(project.key) &&
  projects.filter(other => other.key === project.key).length === 1);
const routes = new Map([
  ['/', ['text/html', readFileSync(new URL('../city.html', import.meta.url))]],
  ['/city.css', ['text/css', readFileSync(new URL('../css/city.css', import.meta.url))]]
]);
for (const name of ['city', 'streets', 'block-design', 'block-studio', 'city-art', 'campus-buildings', 'project-campus', 'civic-landmarks', 'training-landmark',
  'widget-landmarks', 'site-identities', 'ens-publication', 'canopy-registry', 'revival-plans', 'markdown']) {
  routes.set(`/${name}.js`, ['text/javascript', readFileSync(new URL(`../js/${name}.js`, import.meta.url))]);
}
for (const { projects } of streets) for (const { edition } of projects) {
  if (!edition) continue;
  const image = new URL(`../${edition.image}`, import.meta.url);
  if (existsSync(image)) routes.set(`/${edition.image}`, ['image/png', readFileSync(image)]);
  else {
    console.warn(`Supporter #${edition.token}: run node scripts/cache-mint-art.mjs for the artwork.`);
    edition.image = null;
  }
}
for (const { banner: url } of streets.flatMap(street => street.projects)) {
  if (!url?.startsWith('assets/ens-projects/')) continue;
  routes.set(`/${url}`, ['image/webp', readFileSync(new URL(`../${url}`, import.meta.url))]);
}
const host = '127.0.0.1:4187';
createServer((request, response) => {
  if (request.headers.host !== host || request.method !== 'GET') return response.writeHead(404).end();
  const path = request.url.split('?')[0];
  if (path === '/pilot') {
    try {
      const blocks = Object.fromEntries(designs.map(({ id, key }) => [id, readBlock(key, published)]));
      response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      return response.end(JSON.stringify({ streets, blocks, capacity: LOTS_PER_CULDESAC }));
    } catch (error) {
      console.error(error);
      return response.writeHead(500).end('Cannot read pilot block files. Check the preview terminal.');
    }
  }
  const route = routes.get(path);
  if (!route) return response.writeHead(404).end();
  response.writeHead(200, { 'Content-Type': `${route[0]}; charset=utf-8`, 'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'self'; script-src 'self' https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js 'sha256-ZWs/t4erEoaGsko5vJrpwrTHyqvRy5HG9mbgV8M3pAs='; img-src 'self' https://gateway.pinata.cloud https://ipfs.io https://thejollylama.github.io https://euc.li; frame-ancestors 'none'; base-uri 'none'" });
  response.end(route[1]);
}).listen(4187, '127.0.0.1', () => console.log(`Private City study: http://${host}/`));
