import { escapeHTML as esc } from '../js/markdown.js';
import { CREATOR_SALE } from '../js/city-supporters.js';
import { HOST } from './canopy-city-data.mjs';
import { buildBrand } from './agency-brand.mjs';
import { canopyTarget, GO_BASE, renderPage } from './go-links.mjs';

const collection = CREATOR_SALE.collectionAddress.toLowerCase();
const owner = HOST.split(':')[1];
// DecentCanopy office-projects.mjs: signed catalog keys and pre-minter emblem origins.
const signed = {
  'decent-canopy': '0e78af11-6bb7-4907-aeb4-23f6ce3ed0e6', 'decent-busking': 'cd695985-650e-472e-8f3b-64cbb9a7f682',
  'big-nuten': 'b5053fb2-dfa8-4716-a53f-d7c8376daf6b', 'green-tea-party': 'bb15e18e-41de-4f79-9479-9ebcc3e5e467',
  'green-tea-hut': 'd7b0625b-6c51-4e32-acfc-9fb8491e1b01', artfi: '28377fac-88b3-46a0-8d04-5939caf3868e',
  'qart-code': '606f2aed-eb5b-40bb-841f-1abadca8f811'
};
const origins = ['head','market','decent-jukebox','dvert','dbusk-radio','decent-busking','big-nuten','calendar',
  'pilgrimages','decent-canopy','asteroid','dhearse','dmtv','decent-outreach','decent-outreach'];
// Confirmed creator-minter productProject bindings at Base block 78178712, not guesses from names.
const series = [
  '0x405bb3cdf23833bb27bad6629b7cd4f01688235f:c3ca1e7b-28e0-4a72-be70-10e04a5354ec',
  '0xe4fa0660aa101c000afd65fec97aa7ec7a544533:2a3501b7-4f19-4b34-8442-73dfd1e952ee',
  '0x476e2651bf97de8a26e4a05a9c8e00a6efa1390c:aebefcea-6bfd-41b1-8d8e-6c0a033f0c23',
  '0xacd59e854adf632d2322404198624f757c868c97:56212490-7750-4e24-b4e2-183b2eff4541',
  '0xacd59e854adf632d2322404198624f757c868c97:4e9fc44a-4d12-4149-ab78-9da01d8d7f63',
  `${owner}:${signed['qart-code']}`
];
const proposal = slug => `${slug.split('/').reverse().join('.')}.decentagency.eth`;
const repoPattern = /^[a-z0-9-]+\/[a-z0-9_][a-z0-9_.-]*$/i;
const baseAddress = /^0x[a-f0-9]{40}$/i;

export function buildTree({ links, map, publication, directory, inventory, board, city, recall, progress, discovered = [], hashEntity, records: signedRecords = [], curated = [] }) {
  const byEntity = new Map(links.map(link => [link.entity, link]));
  const people = links.map(({entity, slug, name, kind}) => ({entity, slug, name, kind, proposedENS: proposal(slug)}));
  const projects = new Map(map.projects.map(p => [p.id, { id:p.id, name:p.name, repository:p.repo,
    status:p.external ? 'External reference' : 'Planning inventory', names:[] }]));
  for (const { id, name, names } of publication.projects) {
    const p = projects.get(id) || { id, name, status:'ENS catalog' };
    p.names = names;
    const repo = publication.profiles[names[0]]?.records?.['com.github'];
    if (!p.repository && repo && repoPattern.test(repo)) p.repository = repo;
    projects.set(id, p);
  }
  projects.get('qart-code').repository = 'TheJollyLaMa/qArt-code';
  const repos = new Map();
  function addRepo(repo, source) {
    if (!repo || !repoPattern.test(repo)) return;
    const key = repo.toLowerCase(), row = repos.get(key) || { repository:repo, sources:[] };
    if (!row.sources.includes(source)) row.sources.push(source);
    repos.set(key, row);
  }
  for (const p of projects.values()) {
    const project = byEntity.get(`decent-project:${owner}:${signed[p.id] || `office-${p.id}`}`);
    p.entity = project?.entity || `office-project:${p.id}`;
    p.slug = project?.slug;
    if (project) p.status = 'Signed project';
    addRepo(p.repository, 'Agency catalog');
  }
  for (const link of links) for (const url of link.declared?.repositories || []) addRepo(url.slice(19), 'Creator declaration');
  for (const [source, rows] of [['City',city.repositories],['Office recall',recall.projects],['Progress',progress.repositories]]) {
    for (const row of rows) addRepo(row.repository, source);
  }
  for (const name of ['DecentCopyRights','DecentMentor','DecentReceipt','DecentWeighIn','MyDecentTimeline']) {
    addRepo(`TheJollyLaMa/${name}`, 'Public candidate · not assigned');
  }
  const work = board.items.map(({id, title, fields, url, repository}) => {
    if (!url.startsWith('https://github.com/')) throw Error(`Invalid Office work link: ${id}`);
    const repo = repository || fields.Project;
    addRepo(repo, 'Office board');
    return { id, title, url, kind:fields.Kind, status:fields.Status, workstream:fields.Workstream,
      repository:repoPattern.test(repo) ? repo : '' };
  });
  const contracts = new Map();
  const declared = links.flatMap(link => (link.declared?.ledgers || []).filter(l=>l.chainId===8453)
    .map(l=>({address:l.address, label:`${link.name} · ${l.label}`, source:'Profile declaration', entity:link.entity})));
  const reviewed = inventory.links.map(l=>({...l, source:`Steward catalog · ${l.kind}`,
    evidence:inventory.sources[l.source].url, repository:inventory.projects.find(p=>p.id===l.project).repo}));
  for (const c of [...city.contracts, ...directory.contracts, ...reviewed, ...declared]) {
    if (!baseAddress.test(c.address)) throw Error('Invalid catalog address');
    const address = c.address.toLowerCase(), row = contracts.get(address) || { address, labels:[], repositories:[], references:[] };
    for (const label of [c.name, c.label, c.display].filter(Boolean)) if (!row.labels.includes(label)) row.labels.push(label);
    row.references.push({source:c.source || (c.display ? 'ENS catalog' : 'City'), project:c.project || c.entity,
      role:c.role, evidence:c.evidence});
    for (const repo of [c.repository, ...(c.links || []).map(l => l.repository)].filter(r => r && repoPattern.test(r))) {
      addRepo(repo, 'Contract catalog');
      if (!row.repositories.includes(repo)) row.repositories.push(repo);
    }
    contracts.set(address, row);
  }
  const pages = [], editions = [], used = new Set(links.map(l => l.slug));
  function claim(slug) {
    if (used.has(slug) || !slug.split('/').every(s => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(s))) {
      throw Error(`Ambiguous Agency path: ${slug}`);
    }
    used.add(slug);
  }
  function page(slug, name, entity, focus = false) {
    claim(slug);
    const target = canopyTarget(entity) + (focus ? '&focus=1' : '');
    pages.push({path:`${slug}/index.html`, html:renderPage({slug,name,target})});
    return target;
  }
  function addEdition(tokenId, parent, source) {
    if (!parent?.slug) throw Error(`Missing parent for Supporter #${tokenId}`);
    const slug = `${parent.slug}/supporter/${tokenId}`, name = `${parent.name} #${tokenId}`;
    const entity = `supporter-edition:8453:${collection}:${tokenId}`;
    editions.push({entity, parent:parent.entity, slug, name, source, proposedENS:proposal(slug),
      asset:`eip155:8453/erc1155:${collection}/${tokenId}`, target:page(slug,name,entity,true)});
  }
  origins.forEach((key, i) => {
    const p = projects.get(key);
    if (!p.slug) {
      p.slug = `${byEntity.get(HOST).slug}/${p.names[0].split('.')[0]}`;
      page(p.slug, p.name, p.entity);
    }
    addEdition(String(70+i), p, 'Agency emblem or OutReach session');
  });
  series.forEach((key, i) => addEdition(String(85+i), byEntity.get(`decent-project:${key}`), 'Creator minter'));
  const hashes = new Map(links.filter(l => l.kind === 'project').map(l => [hashEntity(l.entity),l]));
  for (const { tokenId, projectHash } of discovered) {
    if (!/^[1-9]\d*$/.test(tokenId) || BigInt(tokenId) < 91n || !hashes.has(projectHash)) throw Error('Unbound creator edition');
    addEdition(tokenId, hashes.get(projectHash), 'Creator minter');
  }
  const baskets = projects.get('decent-baskets');
  if (baskets) {
    const canopy = projects.get('decent-canopy');
    page('decentcanopy', canopy.name, canopy.entity);
    baskets.slug = 'decentcanopy/decentbaskets';
    page(baskets.slug, baskets.name, baskets.entity);
    baskets.proposedENS = proposal(baskets.slug);
    baskets.status = 'v0.1 live on Base';
  }
  const brand = buildBrand({ links, projects:[...projects.values()], publication, records:signedRecords, curated, proposal, claim });
  pages.push(...brand.files);
  for (const p of [...people, ...projects.values()]) if (brand.pointers.has(p.slug)) p.brand = brand.pointers.get(p.slug);
  const parents = new Map([...projects.values(), ...people].map(p=>[p.entity,p]));
  for (const entity of new Set(editions.map(e=>e.parent))) {
    const p = parents.get(entity), children = editions.filter(e=>e.parent===entity);
    pages.push({path:`${p.slug}/supporter/index.html`,html:`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.name)} · Supporters</title>
<style>body{margin:2rem auto;padding:1rem;max-width:46rem;background:#081f19;color:#fff;font:1rem/1.6 system-ui;overflow-wrap:anywhere}
a{color:#aff3cf;display:inline-block;padding:.6rem;text-underline-offset:.22em}a:focus-visible{outline:2px solid gold}</style></head>
<body><a href="../../../">← Directory</a> / <a href="../">${esc(p.name)}</a><h1>Supporter editions</h1>${p.brand ? `
<p><a href="${p.brand.url}">🎨 Brand →</a></p>` : ''}
${children.map(e=>`<p><a href="${GO_BASE}${e.slug}/">${esc(e.name)} →</a></p>`).join('\n')}
</body></html>
`});
  }
  return { pages, editions, tree:{ version:1, people, projects:[...projects.values()], work,
    repositories:[...repos.values()].sort((a,b) => a.repository.localeCompare(b.repository, 'en')),
    contracts:[...contracts.values()], editions, publicationBlock:publication.verifiedBlock, ...(brand.agency && { brand:brand.agency }),
    basketPlan:{ standard:'eip155:8453/erc721', canonical:'<creator>/<project>/supporter/basket/<collection>/<id>',
      alias:'decentcanopy/decentbaskets/<collection>/<id>', status:'Alias reserved only · DecentBaskets v0.1 is live on Base' } } };
}

export function renderTree(tree) {
  const a = (url, text) => `<a href="${esc(url)}">${esc(text)}</a>`;
  const group = (name, rows, render) => `<section><h2>${name} · ${rows.length}</h2>${rows.map(row =>
    `<article class="project">${render(row)}</article>`).join('\n')}</section>`;
  return `<nav><a href="#people">Creators</a> · <a href="#supporters">Supporters</a> · <a href="#pipeline">Projects</a> · <a href="#work">Work</a> · <a href="#repos">Repositories</a> · <a href="#contracts">Contracts</a>${tree.brand ? ` · <a href="${GO_BASE}brand/">🎨 Brand</a>` : ''} · <a href="./tree.json">Tree JSON</a></nav>
<label>Find in the Agency <input type="search" placeholder="Name, edition, ENS, repository…" id="find"></label>
<p id="matches" role="status"></p>${tree.brand ? `
<div id="brand"><p>${a(tree.brand.url,'🎨 Brand')} · ${tree.brand.assets} icons, avatars and banners for the Agency, ${tree.brand.creators} creators and ${tree.brand.projects} projects. ${a(tree.brand.manifest,'Manifest JSON ↗')}</p></div>` : ''}
<div id="supporters"><p>Open an exact Base edition to see its current offers. A mint is not necessarily for sale. Proposed names require ENS review.</p>
${group('Supporters',tree.editions,e => `${a(`${GO_BASE}${e.slug}/`,e.name)}<small>/go/${esc(e.slug)}/ · Proposed: ${esc(e.proposedENS)}</small>`)}</div>
<div id="pipeline">${group('Agency projects & references',tree.projects,p =>
    `${p.slug ? a(`${GO_BASE}${p.slug}/`,p.name) : esc(p.name)} · ${esc(p.status)}
    ${tree.editions.some(e=>e.parent===p.entity) ? a(`${GO_BASE}${p.slug}/supporter/`,'Supporters →') : ''}${p.brand ? a(p.brand.url,'🎨 Brand →') : ''}<small>${esc(
      [p.repository,...p.names,p.proposedENS && `Proposed: ${p.proposedENS}`].filter(Boolean).join(' · '))}</small>`)}</div>
<div id="work">${group('Planning Office',tree.work,w => `${a(w.url,w.title)}<small>${esc([w.repository,w.kind,w.workstream,w.status].filter(Boolean).join(' · '))}</small>`)}</div>
<div id="repos">${group('Repositories',tree.repositories,r => `${a(`https://github.com/${r.repository}`,r.repository)}<small>${esc(r.sources.join(' · '))}</small>`)}</div>
<div id="contracts"><p>Catalog references, not a live deployment or ENS check.</p>${group('Base addresses',tree.contracts,c =>
    `${a(`https://basescan.org/address/${c.address}`,c.labels.join(' · '))}<small>${esc(c.address)} · ${esc([...new Set(c.references.map(r=>r.source))].join(' · '))} · ${esc(c.repositories.join(' · '))}</small>`)}</div>
<script>
const search = document.getElementById('find');
search.oninput = () => {
  const query = search.value.trim().toLowerCase();
  let count = 0;
  for (const row of document.querySelectorAll('article')) {
    row.hidden = !row.textContent.toLowerCase().includes(query);
    if (!row.hidden) count++;
  }
  for (const section of document.querySelectorAll('main > div:has(section)')) section.hidden = !section.querySelector('article:not([hidden])');
  document.getElementById('matches').textContent = query ? count + ' matches' : '';
};
</script>`;
}
