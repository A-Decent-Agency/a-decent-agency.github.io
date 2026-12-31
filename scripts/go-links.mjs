// Static short links: /go/<creator>/ and /go/<creator>/<project>/ redirect to Canopy deep links.
// Pure helpers; scripts/build-go-links.mjs fetches and verifies the Canopy index and writes go/.
import { escapeHTML } from '../js/markdown.js';

export const CANOPY_BASE = 'https://thejollylama.github.io/DecentCanopy/';
export const GO_BASE = 'https://decentagency.space/go/';
const WALLET = /^0x[0-9a-f]{40}$/, KEY = /^[a-zA-Z0-9_-]{1,50}$/, MAX_SLUG = 60;

export function slugify(name) {
  return String(name ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, MAX_SLUG).replace(/-+$/, '');
}

// Earlier items win a contested slug. A slug already issued to the same entity is kept, so printed codes never move.
export function assignSlugs(items, previous = new Map()) {
  const taken = new Set(), slugs = new Map();
  for (const { entity, base } of items) {
    const kept = previous.get(entity);
    if (kept && !taken.has(kept) && (kept === base || new RegExp(`^${base}-[1-9][0-9]*$`).test(kept))) {
      taken.add(kept);
      slugs.set(entity, kept);
    }
  }
  for (const { entity, base } of items) {
    if (slugs.has(entity)) continue;
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    taken.add(slug);
    slugs.set(entity, slug);
  }
  return slugs;
}

// Runs in every redirect page via toString(): keep it self-contained.
export function goTarget(target, search = '', hash = '') {
  const base = 'https://thejollylama.github.io/DecentCanopy/';
  const allowed = url => url.protocol === 'https:' && url.href.startsWith(base);
  let url;
  try { url = new URL(target); } catch (error) { return null; }
  if (!allowed(url)) return null;
  const own = new URLSearchParams(url.search), extra = new URLSearchParams();
  new URLSearchParams(search).forEach((value, key) => { if (!own.has(key)) extra.append(key, value); });
  const query = extra.toString();
  if (query) url.search = url.search ? `${url.search.slice(1)}&${query}` : query;
  if (hash && hash !== '#') url.hash = hash;
  return allowed(url) ? url.href : null;
}

// Same deep link as DecentCanopy creator-qr-rules.mjs deepLink(): creators map, focused entity, details panel open.
export const canopyTarget = entity => `${CANOPY_BASE}?canopy=creators&view=1&entity=${entity}&details=1`;

export function renderPage({ slug, name, target, creator }) {
  if (goTarget(target) !== target) throw new Error(`Refusing go/${slug}: target is outside the Canopy.`);
  const script = `(function () {
  try {
    var next = (${goTarget})(${JSON.stringify(target)}, location.search, location.hash);
    if (next) location.replace(next);
  } catch (error) {}
}());`;
  if (/<\/|<!--/.test(script)) throw new Error('Redirect script cannot be inlined safely.');
  const label = creator ? `${name} by ${creator}` : name, href = escapeHTML(target);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHTML(label)} · Decent Canopy</title>
<link rel="canonical" href="${href}">
<script>
${script}
</script>
<noscript><meta http-equiv="refresh" content="0; url=${href}"></noscript>
<style>
html{color-scheme:dark}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#06140c;color:#ffffff;font:18px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{padding:24px;text-align:center}
a.go{display:inline-flex;align-items:center;gap:10px;padding:14px 22px;border:2px solid #ffffff;border-radius:12px;background:#0b3d1f;color:#ffffff;font-weight:700;text-decoration:none}
a.go:hover,a.go:focus-visible{background:#ffffff;color:#06140c;outline:3px solid #facc15;outline-offset:3px}
a.go .tree{font-size:1.1em}
p{margin:16px 0 0;color:#e2e8f0;font-size:15px}
</style>
</head>
<body>
<main>
<a class="go" href="${href}"><span class="tree" aria-hidden="true">🌳</span> ${escapeHTML(label)}</a>
<p>Opening on the Decent Canopy…</p>
</main>
</body>
</html>
`;
}

// creators: verified { record, publishedAt } entries; previous: the last go/index.json, if any.
export function buildGoLinks({ creators, publications = [], previous = null, now = new Date() }) {
  const first = new Map();
  for (const { wallet, status, updatedAt } of publications) {
    if (status === 'published' && !(first.get(wallet) <= updatedAt)) first.set(wallet, updatedAt);
  }
  const people = creators.map(({ record, publishedAt }) => ({ record, since: first.get(record.wallet) || publishedAt || record.updatedAt || '' }))
    .filter(({ record }) => WALLET.test(record.wallet))
    .sort((a, b) => a.since < b.since ? -1 : a.since > b.since ? 1 : a.record.wallet < b.record.wallet ? -1 : 1);
  const issued = new Map((previous?.links ?? []).map(link => [link.entity, link.slug]));
  const creatorSlugs = assignSlugs(people.map(({ record }) => ({
    entity: `decent-creator:${record.wallet}`, base: slugify(record.name) || `creator-${record.wallet.slice(2, 8)}`
  })), issued);
  const links = [], pages = [];
  for (const { record } of people) {
    const entity = `decent-creator:${record.wallet}`, slug = creatorSlugs.get(entity);
    links.push({ slug, kind: 'creator', name: record.name, entity, target: canopyTarget(entity) });
    const projects = (record.projects ?? []).filter(project => KEY.test(project?.key ?? ''));
    const prefix = `${slug}/`, nested = new Map([...issued].filter(([, value]) => value.startsWith(prefix))
      .map(([id, value]) => [id, value.slice(prefix.length)]));
    const projectSlugs = assignSlugs(projects.map(project => ({
      entity: `decent-project:${record.wallet}:${project.key}`, base: slugify(project.name) || 'project'
    })), nested);
    for (const project of projects) {
      const id = `decent-project:${record.wallet}:${project.key}`;
      links.push({ slug: `${slug}/${projectSlugs.get(id)}`, kind: 'project', name: project.name, entity: id, target: canopyTarget(id) });
      pages.push({ slug: `${slug}/${projectSlugs.get(id)}`, name: project.name, target: canopyTarget(id), creator: record.name });
    }
    pages.push({ slug, name: record.name, target: canopyTarget(entity) });
  }
  const unchanged = previous && JSON.stringify(previous.links) === JSON.stringify(links);
  const manifest = { version: 1, generatedAt: unchanged ? previous.generatedAt : now.toISOString(), links };
  return { manifest, pages: pages.map(page => ({ path: `${page.slug}/index.html`, html: renderPage(page) })) };
}
