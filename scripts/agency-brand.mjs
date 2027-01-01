// Brand folders for the public directory: /go/brand/ (Agency) and /go/<slug>/brand/ (creator or project with artwork).
// Pure and offline: every manifest and gallery comes from records the generator already verified, plus data/brand-assets.json.
// Proposals only. Nothing here reads a network or writes an ENS record.
import { escapeHTML as esc } from '../js/markdown.js';
import records from './vendor/canopy/creator-records.cjs';
import { CANOPY_BASE, GO_BASE } from './go-links.mjs';

export const BRAND_FORMAT = 'decent-brand-v1';
export const BRAND_STATUS = 'Proposal only · no ENS record written';
export const BRAND_ENS = 'brand.decentagency.eth';
export const UNRECORDED = 'Agency artwork · license not separately recorded';
const ROLES = ['avatar', 'header', 'banner', 'image', 'icon'];
const SOURCE = { ens: 'ENS publication', signed: 'Signed creator record', catalog: 'Agency icon catalog' };
const FORMATS = { png: 'png', webp: 'webp', gif: 'gif', jpg: 'jpg', jpeg: 'jpg' };
const SAFE = /^[A-Za-z0-9\-._~:/?#@!$&()*+,;=%]+$/, SHA = /^[0-9a-f]{64}$/, ID = /^[A-Za-z0-9][A-Za-z0-9:._-]{0,200}$/;
const LOCAL = /^assets\/[A-Za-z0-9][A-Za-z0-9._/-]*\.(?:webp|png|jpe?g|gif)$/;
// Retired Artizen banyan/tree artwork never enters a brand folder, whatever its source.
const RETIRED = /artizen|season[-_ ]?7|banyan/i;
const AGENCY = 'a-decent-agency';

const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const order = (a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role) || cmp(a.title.toLowerCase(), b.title.toLowerCase()) || cmp(a.title, b.title) || cmp(a.id, b.id);
const folder = slug => `${GO_BASE}${slug ? `${slug}/` : ''}brand/`;
const push = (map, key, value) => (map.get(key) ?? map.set(key, []).get(key)).push(value);
const extension = url => FORMATS[/\.([a-z0-9]+)$/i.exec(url.split(/[?#]/)[0].split('/').pop())?.[1]?.toLowerCase()] || '';

// Only https: (public host, no credentials) and ipfs://<cid>/<path> with characters that are safe in an attribute.
export function brandURL(value, { ipfs = false } = {}) {
  if (typeof value !== 'string' || value.length > 2048 || !SAFE.test(value)) return '';
  if (value.startsWith('ipfs://')) {
    const [cid, ...path] = value.slice(7).split('/');
    return ipfs && records.CID.test(cid) && path.every(part => /^[A-Za-z0-9._~%-]+$/.test(part) && !/^\.+$/.test(part)) ? value : '';
  }
  try {
    const url = records.publicArtwork(value);
    return url.length <= 2048 && SAFE.test(url) ? url : '';
  } catch { return ''; }
}

const retired = text => { try { return RETIRED.test(decodeURIComponent(text)); } catch { return true; } };
// A gateway URL already names its content: https://<gateway>/ipfs/<cid>/<path> is ipfs://<cid>/<path>.
const ipfsOf = url => { const m = /^https:\/\/[^/?#]+\/ipfs\/([^/?#]+)((?:\/[^?#]*)?)$/.exec(url || ''); return m ? brandURL(`ipfs://${m[1]}${m[2]}`, { ipfs: true }) : ''; };

// Keys stay in this order so output is byte-stable. Returns null when the asset is unsafe, unnamed or retired.
function make({ id, role, title, project = '', ens, preview, original, sha256, previewSha256, source, attribution, license, notice, note }) {
  const url = brandURL(preview), from = brandURL(original, { ipfs: true }), name = typeof title === 'string' ? title.trim().slice(0, 140) : '';
  if (!url || !name || !ROLES.includes(role) || !ID.test(id) || retired(`${url} ${from} ${name}`)) return null;
  const format = extension(url), first = extension(from), text = v => typeof v === 'string' && v.trim() ? v.trim().slice(0, 400) : '';
  const out = { id, role, title: name, project, ...(ens && { ens }), preview: url, ...(from && { original: from }),
    ...(SHA.test(sha256) && { sha256 }), ...(SHA.test(previewSha256) && { previewSha256 }),
    ...(format && { format }), ...(first && first !== format && { originalFormat: first }), source };
  for (const [key, value] of Object.entries({ attribution, license, notice: brandURL(notice), note })) if (text(value)) out[key] = text(value);
  return out;
}

// Reviewed, committed list. An entry that is unsafe, retired or outside Canopy's assets fails the build instead of being skipped.
export function curatedAssets(file) {
  if (file?.format !== 'decent-brand-assets-v1' || !Array.isArray(file.assets)) throw Error('Invalid brand asset list');
  const seen = new Set();
  return file.assets.map(row => {
    const asset = row?.role === 'icon' && typeof row.project === 'string' && row.url?.startsWith(`${CANOPY_BASE}assets/`)
      && make({ id: row.id, role: 'icon', title: row.title, project: row.project, preview: row.url, source: SOURCE.catalog,
        attribution: row.attribution, license: row.license, notice: row.notice, note: row.note });
    if (!asset || seen.has(asset.id) || (row.format && row.format !== asset.format)) throw Error(`Invalid brand asset: ${row?.id}`);
    seen.add(asset.id);
    return asset;
  });
}

// publication.profiles[<ens name>].artwork.{avatar,header} belongs to the project whose names list includes it.
export function publicationAssets(publication) {
  const out = new Map();
  for (const { id: project, name, names = [] } of publication?.projects ?? []) {
    const art = names.map(ens => [ens, publication.profiles?.[ens]?.artwork]).filter(([, a]) => a);
    for (const [ens, artwork] of art) for (const role of ['avatar', 'header']) {
      const row = artwork[role];
      if (!row || !LOCAL.test(row.local || '') || row.local.includes('..')) continue;
      const many = art.filter(([, a]) => a[role]).length > 1;
      const asset = make({ id: `ens:${ens}:${role}`, role, title: `${name} ${role}${many ? ` · ${ens.split('.')[0]}` : ''}`, project, ens,
        preview: `${CANOPY_BASE}${row.local}`, original: row.uri, sha256: row.sourceSha256, previewSha256: row.previewSha256,
        source: SOURCE.ens, license: UNRECORDED });
      if (asset) push(out, project, asset);
    }
  }
  return out;
}

// Signed creator records: only fields the vendored validator normalizes (avatar, header, project image and banner).
// idOf maps a signed project entity to its catalog id, so all artwork of one project shares one `project` value.
export function signedAssets(list, idOf = new Map()) {
  const out = new Map();
  const add = (entity, role, title, url, project) => {
    const asset = make({ id: `signed:${entity}:${role}`, role, title, project, preview: url, original: ipfsOf(brandURL(url)), source: SOURCE.signed });
    if (asset) push(out, entity, asset);
  };
  for (const record of list) {
    if (!/^0x[0-9a-f]{40}$/.test(record?.wallet)) continue;
    const creator = `decent-creator:${record.wallet}`;
    add(creator, 'avatar', `${record.name} avatar`, record.avatar, '');
    add(creator, 'header', `${record.name} header`, records.creatorIdentity(record).header, '');
    for (const project of record.projects ?? []) {
      let entity;
      try { entity = records.projectId(record.wallet, project.key); } catch { continue; }
      add(entity, 'image', `${project.name} image`, project.image, idOf.get(entity) || entity);
      add(entity, 'banner', `${project.name} banner`, records.projectBanner(record, project.key), idOf.get(entity) || entity);
    }
  }
  return out;
}

// Within one scope the same file is listed once, even when a record names it by gateway URL and the ENS publication by ipfs://.
// `strict: false` (the Agency list) only merges identical ids, so every group can still point at its own asset ids.
function unique(list, strict = true) {
  const seen = new Set();
  return list.filter(a => {
    const keys = strict ? [a.id, a.original || '', a.preview].filter(Boolean) : [a.id];
    if (keys.some(key => seen.has(key))) return false;
    keys.forEach(key => seen.add(key));
    return true;
  }).sort(order);
}

const pointer = (node, count) => ({ url: folder(node.slug), manifest: `${folder(node.slug)}index.json`, proposedENS: node.ens, assets: count });

function page(title, body) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${esc(title)} · Brand · A Decent Agency</title>
<style>
html{color-scheme:dark}
body{margin:0;background:#081f19;color:#e7f6eb;font:1rem/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;overflow-wrap:anywhere}
main{max-width:64rem;margin:0 auto;padding:2.5rem 1rem 5rem}
a{color:#aff3cf;text-underline-offset:.22em}
a:hover{color:#fff}
a:focus-visible{outline:3px solid #fde68a;outline-offset:3px;border-radius:.4rem}
h1{margin:1.5rem 0 .5rem;font-size:clamp(1.8rem,5vw,2.8rem);line-height:1.15;color:#ffe7a0}
h2{margin:4rem 0 1rem;font-size:1.5rem;color:#ffe7a0}
h3{margin:2.5rem 0 1rem;font-size:1.15rem;color:#ffe7a0}
h3 a{color:#ffe7a0;text-decoration:none}
h3 a:hover{text-decoration:underline}
p{margin:.5rem 0}
.crumbs a{display:inline-block;padding:.5rem .5rem .5rem 0}
.url{display:block;margin:.5rem 0;padding:.9rem 1rem;background:#0d2c23;border:1px solid #477868;border-radius:.7rem;color:#fff;font:.95rem/1.5 ui-monospace,monospace;user-select:all}
.go{display:inline-block;padding:.5rem 0}
.fine{margin-top:4rem;color:#d1e4d9;font-size:.9rem}
.grid,.chips{display:grid;gap:1.25rem;margin:0;padding:0;list-style:none}
.grid{grid-template-columns:repeat(auto-fill,minmax(9.5rem,1fr))}
.chips{grid-template-columns:repeat(auto-fill,minmax(14rem,1fr))}
.chips a{display:block;padding:.9rem 1rem;background:#183d31;border-radius:.8rem;color:#ffe7a0;text-decoration:none}
.chips a:hover{background:#24543f;color:#fff}
.tile a{display:block;padding:.7rem;background:#183d31;border-radius:1rem}
.tile img{display:block;width:100%;aspect-ratio:1;object-fit:contain;border-radius:.5rem}
.tile.wide{grid-column:span 2}
.tile.wide img{aspect-ratio:3/1;object-fit:cover}
.tile span{display:block;margin-top:.5rem;font-size:.9rem}
.tile small{display:block;color:#d1e4d9;font:.78rem/1.5 ui-monospace,monospace}
@media (max-width:24rem){.tile.wide{grid-column:auto}}
</style></head><body><main>
${body}
<p class="fine">${esc(BRAND_STATUS)}. Previews are display copies. Licenses and attribution are in the manifest; a license is listed only where its source states one.</p>
</main></body></html>
`;
}

// Tiles stay short: the license when one is recorded, the note only when it is the unrecorded-license disclaimer. Full credits live in the manifest.
const tile = a => {
  const credit = a.license === UNRECORDED ? a.note : a.license;
  return `<li class="tile${a.role === 'header' || a.role === 'banner' ? ' wide' : ''}"><a href="${esc(a.preview)}"><img src="${esc(a.preview)}" alt="${esc(a.title)}" loading="lazy" decoding="async"></a>`
    + `<span>${esc(a.title)}</span><small>${esc([a.role, a.format].filter(Boolean).join(' · '))}</small>`
    + `${credit ? `<small>${esc(credit)}</small>` : ''}</li>`;
};
const grid = list => `<ul class="grid">\n${list.map(tile).join('\n')}\n</ul>`;
const head = (title, slug, count, ens) => `<h1>🎨 ${esc(title)}</h1>
<p>${count} ${count === 1 ? 'image' : 'images'} · Proposed ENS: ${esc(ens)}</p>
<p>Tell an AI tool: use the icons in this manifest.</p>
<code class="url">${esc(folder(slug))}index.json</code>
<a class="go" href="${esc(folder(slug))}index.json">Open manifest ↗</a>`;

function renderNode(node, { parent, children }) {
  const up = parent ? ` / <a href="${esc(folder(parent.slug))}">${esc(parent.name)}</a>` : '';
  return page(node.name, `<p class="crumbs"><a href="${GO_BASE}">← Directory</a> / <a href="${folder('')}">Agency brand</a>${up} / <a href="${GO_BASE}${esc(node.slug)}/">${esc(node.name)}</a></p>
${head(`${node.name} brand`, node.slug, node.assets.length, node.ens)}
${grid(node.assets)}
${children.length ? `<h2>Projects</h2>\n<ul class="chips">\n${children.map(c => `<li><a href="${esc(folder(c.slug))}">${esc(c.name)} · ${c.assets.length}</a></li>`).join('\n')}\n</ul>` : ''}`);
}

function renderAgency({ assets, groups, counts }) {
  const byId = new Map(assets.map(a => [a.id, a]));
  const section = (scope, label) => {
    const rows = groups.filter(g => g.scope === scope).map(g => ({ g, list: g.assets.map(id => byId.get(id)).filter(a => a.role !== 'icon') })).filter(({ list }) => list.length);
    return rows.length ? `<h2>${label}</h2>\n${rows.map(({ g, list }) => `<h3>${g.url ? `<a href="${esc(g.url)}">${esc(g.name)}</a>` : esc(g.name)} · ${g.count}</h3>\n${grid(list)}`).join('\n')}` : '';
  };
  const icons = assets.filter(a => a.role === 'icon');
  return page('Agency', `<p class="crumbs"><a href="${GO_BASE}">← Directory</a></p>
${head('A Decent Agency brand', '', counts.assets, BRAND_ENS)}
<h2>Icons</h2>
${grid(icons)}
${section('creator', 'Creators')}
${section('project', 'Projects')}`);
}

// One brand folder per node with artwork. `proposal` maps a slug to its existing proposed ENS name; `claim` reserves a path
// (agency-tree passes its page() collision guard). Returns files to write, tree pointers by slug and the Agency summary.
export function buildBrand({ links, projects, publication, records: signed = [], curated = [], proposal, claim = () => {} }) {
  const known = new Set(projects.map(p => p.id)), byEntity = new Map(projects.map(p => [p.entity, p]));
  const ens = publicationAssets(publication), own = signedAssets(signed, new Map(projects.map(p => [p.entity, p.id])));
  const icons = new Map(), agencyWide = [];
  for (const asset of curated) known.has(asset.project) ? push(icons, asset.project, asset) : agencyWide.push(asset);
  const assetsOf = (entity, project) => unique([...(project ? ens.get(project.id) ?? [] : []), ...(own.get(entity) ?? []), ...(project ? icons.get(project.id) ?? [] : [])]);
  const nodes = links.map(({ kind, name, slug, entity }) => ({ scope: kind, name, slug, entity, assets: assetsOf(entity, kind === 'project' && byEntity.get(entity)) }));
  const issued = new Set(links.map(l => l.slug));
  for (const p of projects) if (!issued.has(p.slug)) nodes.push({ scope: 'project', name: p.name, slug: p.slug || '', entity: p.entity, assets: assetsOf(p.entity, p) });

  const pages = nodes.filter(n => n.slug && n.assets.length);
  for (const node of pages) node.ens = `brand.${proposal(node.slug)}`;
  const files = [], pointers = new Map(), agency = unique([...nodes.flatMap(n => n.assets), ...agencyWide], false);
  if (!agency.length) return { files, pointers, agency: null };
  claim('brand');
  for (const node of pages) {
    claim(`${node.slug}/brand`);
    const parent = node.scope === 'project' && pages.find(c => c.scope === 'creator' && node.slug.startsWith(`${c.slug}/`));
    const children = node.scope === 'creator' ? pages.filter(c => c.scope === 'project' && c.slug.startsWith(`${node.slug}/`)) : [];
    const manifest = { format: BRAND_FORMAT, scope: node.scope, name: node.name, slug: node.slug, entity: node.entity, url: folder(node.slug),
      manifest: `${folder(node.slug)}index.json`, proposedENS: node.ens, status: BRAND_STATUS, agency: folder(''),
      ...(parent && { creator: { name: parent.name, slug: parent.slug, url: folder(parent.slug) } }),
      ...(children.length && { projects: children.map(c => ({ name: c.name, slug: c.slug, url: folder(c.slug), assets: c.assets.length })) }),
      assets: node.assets };
    files.push({ path: `${node.slug}/brand/index.json`, html: `${JSON.stringify(manifest, null, 2)}\n` },
      { path: `${node.slug}/brand/index.html`, html: renderNode(node, { parent, children }) });
    pointers.set(node.slug, pointer(node, node.assets.length));
  }
  const groupOf = (scope, name, slug, entity, list) => ({ scope, name, slug, entity, url: slug && pointers.has(slug) ? folder(slug) : '', count: list.length, assets: list.map(a => a.id) });
  const seen = new Set(), groups = [];
  if (agencyWide.length) groups.push(groupOf('agency', 'Agency icons', '', AGENCY, unique(agencyWide)));
  for (const n of nodes) if (n.assets.length && !seen.has(n.entity) && seen.add(n.entity)) groups.push(groupOf(n.scope, n.name, n.slug, n.entity, n.assets));
  groups.sort((a, b) => cmp(a.scope, b.scope) || cmp(a.name.toLowerCase(), b.name.toLowerCase()) || cmp(a.entity, b.entity));
  const byRole = Object.fromEntries(ROLES.map(role => [role, agency.filter(a => a.role === role).length]).filter(([, n]) => n));
  const counts = { assets: agency.length, byRole, creators: groups.filter(g => g.scope === 'creator').length,
    projects: groups.filter(g => g.scope === 'project').length, pages: pages.length };
  const manifest = { format: BRAND_FORMAT, scope: 'agency', name: 'A Decent Agency', slug: '', entity: AGENCY, url: folder(''), manifest: `${folder('')}index.json`,
    proposedENS: BRAND_ENS, status: BRAND_STATUS, counts, groups, assets: agency };
  files.push({ path: 'brand/index.json', html: `${JSON.stringify(manifest, null, 2)}\n` }, { path: 'brand/index.html', html: renderAgency({ assets: agency, groups, counts }) });
  return { files, pointers, counts, agency: { ...pointer({ slug: '', ens: BRAND_ENS }, agency.length), creators: counts.creators, projects: counts.projects } };
}

export const brandSlugs = tree => new Set(tree.people.filter(p => p.brand).map(p => p.slug));
