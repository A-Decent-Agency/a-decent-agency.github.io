// Daily and on Canopy dispatch: every verified Canopy creator and project gets a static /go/ short link.
// Usage: node scripts/build-go-links.mjs [path-or-URL of decent-creators.json]
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { Contract, JsonRpcProvider, ZeroHash, id, verifyMessage } from 'ethers';
import { CREATOR_SALE } from '../js/city-supporters.js';
import { buildTree, renderTree } from './agency-tree.mjs';
import { brandSlugs, curatedAssets } from './agency-brand.mjs';
import records from './vendor/canopy/creator-records.cjs';
import ledger from './vendor/canopy/base-inventory.cjs';
import { CANOPY_REPO } from './canopy-city-data.mjs';
import { buildGoLinks, renderDirectory } from './go-links.mjs';

const GO = fileURLToPath(new URL('../go', import.meta.url)), NEXT = `${GO}.next`;

// The same file Canopy serves at /DecentCanopy/data/decent-creators.json, pinned to one commit so a dispatch never reads a stale Pages cache.
async function source(argument) {
  if (argument && !/^https:\/\//.test(argument)) return { label: argument, read: name => JSON.parse(readFileSync(join(dirname(argument),`${name}.json`),'utf8')) };
  let url = argument, label = argument;
  if (!url) {
    const { stdout } = await promisify(execFile)('git', ['ls-remote', CANOPY_REPO, 'refs/heads/main'], { timeout: 20_000 });
    const commit = stdout.split(/\s/)[0];
    if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error('Canopy main not found');
    url = `https://raw.githubusercontent.com/TheJollyLaMa/DecentCanopy/${commit}/data/decent-creators.json`;
    label = `Canopy ${commit.slice(0, 7)}`;
  }
  return { label, read: async name => {
    const response = await fetch(new URL(`${name}.json`,url), { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error(`${name}.json HTTP ${response.status}`);
    return response.json();
  }};
}

// Scheduled builds read new IDs at one confirmed height. Never infer a project from an edition name.
async function discover() {
  const provider = new JsonRpcProvider('https://mainnet.base.org', 8453);
  try {
    const nft = new Contract(CREATOR_SALE.collectionAddress, ['function nextTokenId() view returns(uint256)',
      'function totalMinted(uint256) view returns(uint256)'],provider);
    const minter = new Contract(CREATOR_SALE.minterAddress, ['function productProject(uint256) view returns(bytes32)',
      'function collection() view returns(address)'],provider);
    const at = { blockTag:await provider.getBlockNumber()-12 };
    const end = await nft.nextTokenId(at), found = [];
    if (end < 91n || (await minter.collection(at)).toLowerCase() !== CREATOR_SALE.collectionAddress.toLowerCase())
      throw Error('Base reader or minter does not match the reviewed inventory');
    for (let i=91n; i<end; i++) {
      const projectHash = await minter.productProject(i,at);
      if (projectHash !== ZeroHash && await nft.totalMinted(i,at) > 0n) found.push({ tokenId:String(i), projectHash });
    }
    return found;
  } finally { provider.destroy(); }
}
const { label, read } = await source(process.argv[2]);
const [index,map,publication,directory,envelope] = await Promise.all(
  ['decent-creators','agency-map','ens-publication','agency-ens-directory','base-ledger-inventory'].map(read));
const inventory = ledger.verify(envelope,{id,verifyMessage});
// Fails closed: one unverifiable record stops the run and the committed pages stay as they were.
const { creators } = records.verifyPublicIndex(index, verifyMessage);
const manifestPath = `${GO}/index.json`;
const previous = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : null;
const { manifest, pages } = buildGoLinks({
  creators: creators.map(({ entry, record }) => ({ record, publishedAt: entry.publishedAt })), publications: index.publications, previous
});
const local = file => JSON.parse(readFileSync(new URL(`../data/${file}.json`,import.meta.url),'utf8'));
const discovered = process.argv[2] ? previous?.discovered || [] : await discover();
const { pages: extra, editions, tree } = buildTree({links:manifest.links,map,publication,directory,inventory,discovered,hashEntity:id,
  board:local('project'),city:local('city-connections'),recall:local('project-recall'),progress:local('progress'),
  records:creators.map(({record}) => record),curated:curatedAssets(local('brand-assets'))});
for (const prior of previous?.editions || []) {
  if (!editions.some(e => e.entity === prior.entity && e.slug === prior.slug)) throw Error(`Refusing to drop issued route ${prior.slug}`);
}
if (JSON.stringify(previous?.editions) !== JSON.stringify(editions)) manifest.generatedAt = new Date().toISOString();
const catalog = tree.projects.filter(p=>p.slug && p.entity.startsWith('office-project:')).map(({entity,slug})=>({entity,slug}));
Object.assign(manifest, { catalog, editions, discovered });
pages.push(...extra);

rmSync(NEXT, { recursive: true, force: true });
for (const { path, html } of pages) {
  mkdirSync(dirname(`${NEXT}/${path}`), { recursive: true });
  writeFileSync(`${NEXT}/${path}`, html);
}
mkdirSync(NEXT, { recursive: true });
writeFileSync(`${NEXT}/index.json`, `${JSON.stringify(manifest, null, 2)}\n`);
writeFileSync(`${NEXT}/tree.json`, `${JSON.stringify(tree, null, 2)}\n`);
writeFileSync(`${NEXT}/index.html`, renderDirectory(manifest,renderTree(tree),brandSlugs(tree)));
rmSync(GO, { recursive: true, force: true });
renameSync(NEXT, GO);
console.log(`From ${label}: ${manifest.links.length} signed links, ${editions.length} Supporters, ${tree.projects.length} projects, ${tree.repositories.length} repositories, ${tree.contracts.length} addresses, ${tree.work.length} Office cards, ${tree.brand?.assets ?? 0} brand assets on ${extra.filter(f => f.path.endsWith('brand/index.html')).length} brand pages.`);
