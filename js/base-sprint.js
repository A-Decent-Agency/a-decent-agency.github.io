import { escapeHTML as esc } from './markdown.js';

// Reviewed public snapshot of the Base deployment sprint. Addresses were checked against
// on-chain bytecode, BaseScan source verification and Sourcify exact matches on CHECKED_AT.
export const BASE_CHAIN = Object.freeze({ id: 8453, name: 'Base', explorer: 'https://basescan.org' });
const gh = (repository, kind, number) => `https://github.com/${repository}/${kind}/${number}`;
const pr = (repository, number, title) => ({ repository, number, title, url: gh(repository, 'pull', number) });

export const BASE_SPRINT = Object.freeze({
  checkedAt: '2026-11-28',
  workCheckedAt: '2026-12-07',
  summary: 'Every Decent app now runs on Base. Other chains are retired and kept as history only.',
  contracts: [
    { name: 'Ommm v1', role: 'Shared USDC-backed reward token for every Decent app', address: '0xD3244Ac3552e983bdf2b9DD5c0FE51410447b778',
      repositories: ['TheJollyLaMa/DLang', 'TheJollyLaMa/DecentHead', 'TheJollyLaMa/DecentMarket', 'TheJollyLaMa/DecentAirdrop'],
      source: pr('TheJollyLaMa/DLang', 10, 'Add shared Ommm v1 with funded per-app reward pools'),
      manifest: 'https://github.com/TheJollyLaMa/DLang/blob/main/public/dlang/ommm-deployment.json' },
    { name: 'DLang learning pool', role: 'Funded Ommm pool for DLang learning rewards', address: '0x3B565e005e2d411e252510eAF367cbB1B1FeC5FA',
      repositories: ['TheJollyLaMa/DLang'], source: pr('TheJollyLaMa/DLang', 10, 'Add shared Ommm v1 with funded per-app reward pools'),
      manifest: 'https://github.com/TheJollyLaMa/DLang/blob/main/public/dlang/ommm-deployment.json' },
    { name: 'DLang voice pool', role: 'Funded Ommm pool for DLang voice rewards', address: '0x9c700aD2bDA94F7a604cd93FEC179088259547c8',
      repositories: ['TheJollyLaMa/DLang'], source: pr('TheJollyLaMa/DLang', 10, 'Add shared Ommm v1 with funded per-app reward pools'),
      manifest: 'https://github.com/TheJollyLaMa/DLang/blob/main/public/dlang/ommm-deployment.json' },
    { name: 'DecentEscrowV1', role: 'Escrow orders for Decent apps', address: '0xe693Df57DF02a037eD462BF6d3cc225067235eD7',
      repositories: ['TheJollyLaMa/DecentEscrow'], source: pr('TheJollyLaMa/DecentEscrow', 5, 'Deploy Escrow V1 on Base and make the app Base-only'),
      manifest: 'https://github.com/TheJollyLaMa/DecentEscrow/blob/main/default/deployment.json', app: 'https://thejollylama.github.io/DecentEscrow/',
      recovery: 'Prototype admin recovery owned by decentagency.eth.' },
    { name: 'DecentSubscriptionsV1', role: 'Prepaid subscription plans', address: '0x71b6D4E7d6f71A50d7C1638058a13C5655dCAeAe',
      repositories: ['TheJollyLaMa/DecentSubscriptions'], source: pr('TheJollyLaMa/DecentSubscriptions', 6, 'Deploy Subscriptions V1 on Base and make the app Base-only'),
      manifest: 'https://github.com/TheJollyLaMa/DecentSubscriptions/blob/main/default/deployment.json', app: 'https://thejollylama.github.io/DecentSubscriptions/' },
    { name: 'DecentAirdropV1', role: 'Same-chain native and ERC-20 distributions', address: '0x64Ace0BDc76c18Fa07dbe2cDC8CAaB510FB71961',
      repositories: ['TheJollyLaMa/DecentAirdrop'], source: pr('TheJollyLaMa/DecentAirdrop', 7, 'Deploy Airdrop V1 on Base and make the app Base-only'),
      manifest: 'https://github.com/TheJollyLaMa/DecentAirdrop/blob/main/data/deployment.json', app: 'https://thejollylama.github.io/DecentAirdrop/',
      recovery: 'Prototype admin recovery owned by decentagency.eth.' },
  ],
  retired: [
    { name: 'Old Ommm reserve', address: '0xD5062a20A9eC942322fb63407DC5B327cF9AA8b6', note: 'Awards paused' },
    { name: 'Old Ommm staircase', address: '0xFEEe3bEBa3e897f3db00D45CCF4Ed6927e0e301f', note: 'Recovered to steward' },
    { name: 'Old voice pilot', address: '0x8fff93A94eDe08c462C2e6D1A61FE64Fb2F3aDB1', note: 'Recovered to steward' },
  ],
  docs: [
    pr('TheJollyLaMa/DecentHead', 37, 'Point Ommm at shared Base v1'), pr('TheJollyLaMa/DecentHead', 38, 'Base-only docs'),
    pr('TheJollyLaMa/DecentMarket', 94, 'Point Ommm at shared Base v1'), pr('TheJollyLaMa/DecentMarket', 95, 'Base-only docs'),
    pr('TheJollyLaMa/DecentEscrow', 4, 'Base-only docs'), pr('TheJollyLaMa/DecentSubscriptions', 5, 'Base-only docs'),
    pr('TheJollyLaMa/DecentAirdrop', 6, 'Point Ommm at shared Base v1'), pr('TheJollyLaMa/DLang', 11, 'Point Ommm at shared Base v1'),
  ],
  merged: [
    { label: 'Creator Supporter minter', repository: 'TheJollyLaMa/DecentMarket', state: 'Merged source', url: gh('TheJollyLaMa/DecentMarket', 'pull', 93), ref: 'DecentMarket #93',
      detail: 'A minter sidecar on the existing DecentNFT v0.2 Supporter collection 0xe63EC9f8228720bAAC2fD528C0A6d06B3Dc5439B. One collection, no migration.' },
    { label: 'First Project campaign', repository: 'TheJollyLaMa/DecentCanopy', state: 'Merged source', url: gh('TheJollyLaMa/DecentCanopy', 'pull', 78), ref: 'DecentCanopy #78',
      detail: 'Twelve registrations at $5 Base USDC each, plus admin and creator DCal ankh menus.' },
    { label: 'Creator trees, Supporter cards and ledger layer', repository: 'TheJollyLaMa/DecentCanopy', state: 'Merged source', url: gh('TheJollyLaMa/DecentCanopy', 'pull', 95), ref: 'DecentCanopy #95',
      detail: 'Native creator/project cards, edition discovery and ledger views. Publication, minting and settlement retain their separate authorization and receipt checks.' },
  ],
  inProgress: [
    { label: 'Busking collective self-minter', repository: 'TheJollyLaMa/DecentBusking', state: 'Open issue', url: gh('TheJollyLaMa/DecentBusking', 'issues', 404), ref: 'Refs DecentBusking #404',
      detail: 'Temporary minter roles, authority delegation and succession recovery for the collective.' },
    { label: 'Ommm settlement funding adapter', repository: 'TheJollyLaMa/ArtFi', state: 'Deploying', url: gh('TheJollyLaMa/ArtFi', 'pull', 65), ref: 'ArtFi #65',
      detail: 'Bridges shared Ommm reward pools into settlement funds. Deployment is underway; no live address is published yet.' },
    { label: 'DLang voice week', repository: 'TheJollyLaMa/DLang', state: 'Tentative', url: 'https://thejollylama.github.io/DLang/', ref: 'Voice pool funded',
      detail: 'A voice practice week paid from the funded voice pool. Dates are tentative.' },
  ],
});

export const basescan = address => `${BASE_CHAIN.explorer}/address/${address}`;
export const sourcify = address => `https://repo.sourcify.dev/${BASE_CHAIN.id}/${address}`;
export const shortAddress = address => `${address.slice(0, 6)}…${address.slice(-4)}`;
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
const link = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;

export function sprintForRepository(repository = '') {
  return {
    contracts: BASE_SPRINT.contracts.filter(contract => contract.repositories.some(entry => same(entry, repository))),
    docs: BASE_SPRINT.docs.filter(entry => same(entry.repository, repository)),
    merged: BASE_SPRINT.merged.filter(entry => same(entry.repository, repository)),
    inProgress: BASE_SPRINT.inProgress.filter(entry => same(entry.repository, repository)),
  };
}

// Short 3D campus sign; contracts first, then in-progress work. Empty when the repo has no sprint work.
export function sprintSignText(repository) {
  const { contracts, inProgress, merged } = sprintForRepository(repository);
  const own = contracts.filter(contract => same(contract.repositories[0], repository));
  if (own.length) return `BASE ${BASE_CHAIN.id} / ${own[0].name.toUpperCase()}${own.length > 1 ? ` + ${own.length - 1} POOLS` : ''} LIVE / VERIFIED`;
  if (contracts.length) return `BASE ${BASE_CHAIN.id} / USES ${contracts.map(contract => contract.name.toUpperCase()).join(' + ')}`;
  if (inProgress.length) return `BASE ${BASE_CHAIN.id} / ${inProgress[0].label.toUpperCase()} / ${inProgress[0].state.toUpperCase()}`;
  if (merged.length) return `BASE ${BASE_CHAIN.id} / ${merged[0].label.toUpperCase()} / MERGED SOURCE`;
  return '';
}

function contractCard(contract, { visit = true } = {}) {
  return `<article class="sprint-contract" data-sprint-address="${esc(contract.address)}">
    <span class="sprint-stone" aria-hidden="true"></span>
    <small class="sprint-chip" data-kind="live">LIVE ON BASE</small>
    <h4>${esc(contract.name)}</h4><p>${esc(contract.role)}</p>
    <code title="${esc(contract.address)}">${esc(shortAddress(contract.address))}</code>
    <p class="sprint-checks"><span>✓ BaseScan verified</span><span>✓ Sourcify exact match</span></p>
    ${contract.recovery ? `<p class="sprint-note">${esc(contract.recovery)}</p>` : ''}
    <p>${link(basescan(contract.address), 'BaseScan')} · ${link(sourcify(contract.address), 'Sourcify')} · ${link(contract.source.url, `PR #${contract.source.number}`)}${contract.app ? ` · ${link(contract.app, 'App')}` : ''}</p>
    ${visit ? `<button type="button" data-recall-site="${esc(contract.repositories[0])}">Visit campus</button>` : ''}
  </article>`;
}
function workCard(entry, { visit = true, merged = false } = {}) {
  return `<article class="sprint-work"><small class="sprint-chip" data-kind="${merged ? 'source' : 'scaffold'}">${esc(entry.state.toUpperCase())} / ${merged ? 'ACCEPTANCE SEPARATE' : 'NOT LIVE'}</small>
    <h4>${esc(entry.label)}</h4><p>${esc(entry.detail)}</p><p>${link(entry.url, entry.ref)}</p>
    ${visit ? `<button type="button" data-recall-site="${esc(entry.repository)}">Visit campus</button>` : ''}</article>`;
}

export function renderBaseSprint() {
  const repoName = repository => repository.split('/')[1];
  return `<div class="base-sprint">
    <div class="sprint-hero"><span class="base-orb" aria-hidden="true"><i></i></span>
      <div><span class="eyebrow">THIS SPRINT / CHECKED ${esc(BASE_SPRINT.checkedAt)}</span>
      <h3>Everything now runs on Base.</h3>
      <p>${esc(BASE_SPRINT.summary)} Chain ID ${BASE_CHAIN.id}. Verified contracts are listed below. Work in progress is marked as not live.</p></div></div>
    <h4 class="sprint-heading">Live on Base</h4>
    <div class="sprint-grid">${BASE_SPRINT.contracts.map(contract => contractCard(contract)).join('')}</div>
    <h4 class="sprint-heading">Docs moved to Base-only</h4>
    <p class="sprint-docs">${BASE_SPRINT.docs.map(entry => `<a class="sprint-pill" href="${esc(entry.url)}" target="_blank" rel="noopener noreferrer">${esc(repoName(entry.repository))} #${entry.number}</a>`).join('')}</p>
    <h4 class="sprint-heading">Merged source / reviewed ${esc(BASE_SPRINT.workCheckedAt)}</h4>
    <div class="sprint-grid">${BASE_SPRINT.merged.map(entry => workCard(entry, { merged: true })).join('')}</div>
    <h4 class="sprint-heading">On the scaffold</h4>
    <div class="sprint-grid">${BASE_SPRINT.inProgress.map(entry => workCard(entry)).join('')}</div>
    <h4 class="sprint-heading">Retired / history only</h4>
    <p class="sprint-docs">${BASE_SPRINT.retired.map(entry => `<a class="sprint-pill" data-kind="retired" href="${esc(basescan(entry.address))}" target="_blank" rel="noopener noreferrer">${esc(entry.name)} · ${esc(entry.note)}</a>`).join('')}</p>
    <p class="sprint-note">Other chains are retired. Their old records stay for history and recovery only. Merged and deployed does not mean every app flow is accepted.</p>
  </div>`;
}

export function renderSprintBrief(repository) {
  const { contracts, docs, inProgress, merged } = sprintForRepository(repository);
  if (!contracts.length && !docs.length && !inProgress.length && !merged.length) return '';
  return `<section class="campus-art-brief base-sprint-brief" aria-label="Base sprint"><span class="eyebrow"><span class="base-dot" aria-hidden="true"></span>BASE SPRINT / ${esc(BASE_SPRINT.checkedAt)}</span>
    <p>This app runs on Base (${BASE_CHAIN.id}). Older chains are history only. Contract checks: ${esc(BASE_SPRINT.checkedAt)}. Source-work review: ${esc(BASE_SPRINT.workCheckedAt)}; merged does not establish deployment or acceptance.</p>
    ${contracts.map(contract => contractCard(contract, { visit: false })).join('')}
    ${merged.map(entry => workCard(entry, { visit: false, merged: true })).join('')}
    ${inProgress.map(entry => workCard(entry, { visit: false })).join('')}
    ${docs.length ? `<p class="sprint-docs">${docs.map(entry => `<a class="sprint-pill" href="${esc(entry.url)}" target="_blank" rel="noopener noreferrer">#${entry.number} ${esc(entry.title)}</a>`).join('')}</p>` : ''}
  </section>`;
}
