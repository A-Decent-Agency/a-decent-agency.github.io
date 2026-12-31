// Pins the exact GitHub Pages artifact of decentagency.space to IPFS as one folder.
// Adapted from DecentCanopy scripts/pinSite.js (Pinata folder upload, CIDv1, bounded recent versions).
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const MANIFEST_PATH = path.join(ROOT, 'ipfs-site.json');
const PIN_URL = 'https://api.pinata.cloud/pinning/pinFileToIPFS';
const UNPIN_URL = 'https://api.pinata.cloud/pinning/unpin/';
// CIDs Canopy pinners hold for ENS snapshots; the City never releases those.
const AGENCY_PINS_URL = 'https://raw.githubusercontent.com/TheJollyLaMa/DecentCanopy/main/data/agency-pins.json';
const FOLDER = 'decentagency-city';
// The City build is ~90 MB (mostly vendor/drawio), so fewer versions than Canopy's five.
export const KEEP_VERSIONS = 3;
export const CID_V1 = /^baf[a-z2-7]{20,100}$/;
const IGNORED = new Set(['.DS_Store', 'Thumbs.db']);

export const pinName = sha => `decentagency.space City ${sha || 'unknown'}`;

export function siteUrls(cid) {
  return {
    dweb: `https://${cid}.ipfs.dweb.link/`,
    inbrowser: `https://${cid}.ipfs.inbrowser.link/`,
    pinata: `https://gateway.pinata.cloud/ipfs/${cid}/`,
  };
}

// Dot-paths (.nojekyll) only steer GitHub Pages; they are not served content.
export function listSiteFiles(dir) {
  const files = [];
  const walk = rel => {
    const abs = path.join(dir, rel);
    const stat = statSync(abs);
    if (stat.isDirectory()) {
      readdirSync(abs).sort().forEach(name => { if (!IGNORED.has(name) && !name.startsWith('.')) walk(path.posix.join(rel, name)); });
    } else if (stat.isFile()) {
      files.push(rel);
    }
  };
  readdirSync(dir).sort().forEach(name => { if (!IGNORED.has(name) && !name.startsWith('.')) walk(name); });
  return files.sort();
}

export function digestSite(files, root) {
  const hash = createHash('sha256');
  let bytes = 0;
  files.forEach(rel => {
    const content = readFileSync(path.join(root, rel));
    bytes += content.length;
    hash.update(rel).update('\0').update(createHash('sha256').update(content).digest()).update('\0');
  });
  return { siteSha256: hash.digest('hex'), bytes };
}

// Older versions are released unless Canopy protects them. If the protected list is unknown (null), nothing is released.
export function nextRecent(previous, current, held) {
  const rows = [current, ...((previous && previous.recent) || [])];
  const seen = new Set();
  const unique = rows.filter(row => row && CID_V1.test(row.cid) && !seen.has(row.cid) && seen.add(row.cid));
  const drop = held ? unique.slice(KEEP_VERSIONS).filter(row => !held.has(row.cid)) : [];
  return { keep: unique.filter(row => !drop.includes(row)), drop };
}

export async function heldAgencyCids(fetchImpl = fetch) {
  try {
    const response = await fetchImpl(AGENCY_PINS_URL, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) return null;
    const data = await response.json();
    return Array.isArray(data?.pins) ? new Set(data.pins.map(row => row.cid)) : null;
  } catch {
    return null;
  }
}

export async function pinFolder(files, token, { root, name, folder = FOLDER, fetchImpl = fetch } = {}) {
  const form = new FormData();
  files.forEach(rel => form.append('file', new Blob([readFileSync(path.join(root, rel))]), `${folder}/${rel}`));
  form.append('pinataMetadata', JSON.stringify({ name }));
  form.append('pinataOptions', JSON.stringify({ cidVersion: 1 }));
  const response = await fetchImpl(PIN_URL, {
    method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form, signal: AbortSignal.timeout(15 * 60 * 1000),
  });
  const text = await response.text();
  if (!response.ok) {
    const hint = response.status === 401 || response.status === 403
      ? ' The PINATA_JWT key needs the legacy "pinFileToIPFS" permission (or admin scope) to upload folders.' : '';
    throw new Error(`Pinata folder upload failed with HTTP ${response.status}: ${text.slice(0, 300)}${hint}`);
  }
  const cid = JSON.parse(text).IpfsHash;
  if (!CID_V1.test(cid || '')) throw new Error('Pinata did not return a valid folder CID.');
  return cid;
}

function readManifest() {
  try { return JSON.parse(readFileSync(MANIFEST_PATH, 'utf8')); } catch { return null; }
}

function setOutput(key, value) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
}

async function main(args) {
  const dryRun = args.includes('--dry-run');
  const siteDir = args.find(arg => !arg.startsWith('--'));
  if (!siteDir) throw new Error('Usage: node scripts/pin-site.mjs [--dry-run] <extracted Pages artifact directory>');
  const files = listSiteFiles(siteDir);
  if (!files.includes('index.html')) throw new Error('The deployed site is missing index.html.');
  const { siteSha256, bytes } = digestSite(files, siteDir);
  const sha = process.env.CITY_SHA || null;
  const previous = readManifest();
  const unchanged = previous?.siteSha256 === siteSha256 && CID_V1.test(previous.cid || '') && process.env.FORCE_PIN !== 'true';
  console.log(`Deployed site: ${files.length} files (${(bytes / 1048576).toFixed(1)} MB), siteSha256 ${siteSha256}`);
  setOutput('changed', 'false');
  if (unchanged) {
    console.log(`Site unchanged; the IPFS copy is still ${previous.uri}`);
    setOutput('cid', previous.cid);
    return;
  }
  if (dryRun) {
    console.log(`Dry run: would pin as "${pinName(sha)}".`);
    return;
  }
  const token = process.env.PINATA_JWT;
  if (!token) throw new Error('PINATA_JWT is required; configure it as a GitHub Actions secret.');
  const pinnedAt = new Date().toISOString();
  const name = pinName(sha);
  const cid = await pinFolder(files, token, { root: siteDir, name });
  const held = await heldAgencyCids();
  const { keep, drop } = nextRecent(previous, { cid, pinnedAt, sha }, held);
  const urls = siteUrls(cid);
  const manifest = {
    format: 'decentagency-city-pin', version: 1, provider: 'Pinata', name,
    cid, uri: `ipfs://${cid}`, gateway: urls.dweb, urls, sha, pinnedAt,
    deployRun: process.env.DEPLOY_RUN_URL || null, siteSha256, fileCount: files.length, bytes, recent: keep,
  };
  writeFileSync(`${MANIFEST_PATH}.tmp`, `${JSON.stringify(manifest, null, 2)}\n`);
  renameSync(`${MANIFEST_PATH}.tmp`, MANIFEST_PATH);
  setOutput('changed', 'true');
  setOutput('cid', cid);
  console.log(`Pinned "${name}" to ${manifest.uri}`);
  console.log(`Open: ${manifest.gateway}`);
  if (!held) console.log("Canopy's protected pin list was unavailable; keeping older City versions pinned.");
  for (const old of drop) {
    const response = await fetch(UNPIN_URL + old.cid, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }).catch(error => ({ ok: false, status: error.message }));
    console.log(response.ok ? `Released old City version ${old.cid}` : `Could not release ${old.cid} (${response.status}); leaving it pinned.`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch(error => {
    console.error(`[pin-site] ${error.message}`);
    process.exitCode = 1;
  });
}
