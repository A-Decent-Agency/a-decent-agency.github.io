import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CANOPY_BASE, assignSlugs } from '../scripts/go-links.mjs';
import { BRAND_FORMAT, brandURL, buildBrand, curatedAssets } from '../scripts/agency-brand.mjs';

const wallet = `0x${'1'.repeat(40)}`, cid = 'bafybeicl2yyesg7fxgbnoks4mvs6yr6gbgqevp6z22qdvgodm4dwt7mr5i';
const loom = `decent-project:${wallet}:k-1`, bare = `decent-project:${wallet}:k-2`;
const proposal = slug => `${slug.split('/').reverse().join('.')}.decentagency.eth`;
const art = name => ({ uri: `ipfs://${cid}/${name}.png`, local: `assets/ens-projects/${name}.webp`, sourceSha256: 'a'.repeat(64), previewSha256: 'b'.repeat(64) });
const icons = assets => curatedAssets({ format: 'decent-brand-assets-v1', assets });
const icon = { id: 'catalog:qart-icon', role: 'icon', title: 'qArt icon', url: `${CANOPY_BASE}assets/qart-icon.webp`, project: '', format: 'webp' };

function input(over = {}) {
  return {
    links: [
      { kind: 'creator', name: 'Ada', slug: 'ada', entity: `decent-creator:${wallet}` },
      { kind: 'project', name: 'Loom', slug: 'ada/loom', entity: loom },
      { kind: 'project', name: 'Bare', slug: 'ada/bare', entity: bare }
    ],
    projects: [{ id: 'loom', name: 'Loom', entity: loom, slug: 'ada/loom' }, { id: 'bare', name: 'Bare', entity: bare, slug: 'ada/bare' }],
    publication: {
      projects: [{ id: 'loom', name: 'Loom', names: ['loom.decentagency.eth'] }, { id: 'bare', name: 'Bare', names: ['bare.decentagency.eth'] }],
      profiles: { 'loom.decentagency.eth': { artwork: { avatar: art('loom-avatar'), header: art('loom-header') } }, 'bare.decentagency.eth': {} }
    },
    records: [{ wallet, name: 'Ada', avatar: `https://gateway.pinata.cloud/ipfs/${cid}`, projects: [{ key: 'k-1', name: 'Loom' }, { key: 'k-2', name: 'Bare' }] }],
    curated: icons([icon]), proposal, ...over
  };
}
const files = result => Object.fromEntries(result.files.map(f => [f.path, f.html]));

test('agency, creator and project scopes share one manifest shape', () => {
  const result = buildBrand(input()), by = files(result);
  assert.deepEqual(Object.keys(by).sort(), ['ada/brand/index.html', 'ada/brand/index.json', 'ada/loom/brand/index.html', 'ada/loom/brand/index.json', 'brand/index.html', 'brand/index.json']);

  const agency = JSON.parse(by['brand/index.json']);
  assert.equal(agency.format, BRAND_FORMAT);
  assert.deepEqual([agency.scope, agency.slug, agency.proposedENS, agency.status], ['agency', '', 'brand.decentagency.eth', 'Proposal only · no ENS record written']);
  assert.deepEqual(agency.counts, { assets: 4, byRole: { avatar: 2, header: 1, icon: 1 }, creators: 1, projects: 1, pages: 2 });
  assert.deepEqual(agency.groups.map(g => [g.scope, g.name, g.count, g.url]), [['agency', 'Agency icons', 1, ''], ['creator', 'Ada', 1, 'https://decentagency.space/go/ada/brand/'],
    ['project', 'Loom', 2, 'https://decentagency.space/go/ada/loom/brand/']]);
  for (const id of agency.groups.flatMap(g => g.assets)) assert.ok(agency.assets.some(a => a.id === id), `${id} resolves`);

  const project = JSON.parse(by['ada/loom/brand/index.json']);
  assert.deepEqual([project.scope, project.url, project.proposedENS, project.creator.slug], ['project', 'https://decentagency.space/go/ada/loom/brand/', 'brand.loom.ada.decentagency.eth', 'ada']);
  assert.deepEqual(project.assets.map(a => [a.id, a.role, a.format, a.source]), [
    ['ens:loom.decentagency.eth:avatar', 'avatar', 'webp', 'ENS publication'], ['ens:loom.decentagency.eth:header', 'header', 'webp', 'ENS publication']]);
  assert.equal(project.assets[0].preview, `${CANOPY_BASE}assets/ens-projects/loom-avatar.webp`);
  assert.equal(project.assets[0].original, `ipfs://${cid}/loom-avatar.png`);
  assert.equal(project.assets[0].sha256, 'a'.repeat(64));

  const creator = JSON.parse(by['ada/brand/index.json']);
  assert.deepEqual([creator.scope, creator.proposedENS, creator.projects], ['creator', 'brand.ada.decentagency.eth', [{ name: 'Loom', slug: 'ada/loom', url: 'https://decentagency.space/go/ada/loom/brand/', assets: 2 }]]);
  assert.deepEqual(creator.assets.map(a => [a.role, a.original]), [['avatar', `ipfs://${cid}`]]);
  assert.deepEqual([...result.pointers.keys()].sort(), ['ada', 'ada/loom']);
});

test('output is byte-stable whatever the input order', () => {
  const two = { ...icon, id: 'catalog:a-first', title: 'A first', url: `${CANOPY_BASE}assets/Ens_Eth_Breathe-still.png`, format: 'png' };
  const a = input({ curated: icons([icon, two]) }), b = input({ curated: icons([two, icon]) });
  b.links.reverse();
  b.projects.reverse();
  b.records[0].projects.reverse();
  assert.deepEqual(files(buildBrand(b)), files(buildBrand(a)));
  assert.equal(files(buildBrand(a))['brand/index.json'], files(buildBrand(input({ curated: icons([icon, two]) })))['brand/index.json']);
  assert.ok(!/generatedAt|\d{4}-\d{2}-\d{2}T/.test(files(buildBrand(a))['brand/index.json']), 'no timestamp to make a noisy diff');
});

test('only https: and safe ipfs: URLs get through, and HTML is escaped', () => {
  for (const bad of ['javascript:alert(1)', 'data:image/png;base64,AAAA', 'http://example.com/a.png', 'https://example.com/a".png', 'https://example.com/a b.png',
    'https://example.com/<a>.png', 'https://user:pw@example.com/a.png', `ipfs://${cid}/../x.png`, 'file:///etc/passwd']) assert.equal(brandURL(bad, { ipfs: true }), '', bad);
  assert.equal(brandURL(`ipfs://${cid}/a.png`), '', 'ipfs: is only for the original');
  assert.equal(brandURL(`ipfs://${cid}/a.png`, { ipfs: true }), `ipfs://${cid}/a.png`);

  const unsafe = input();
  unsafe.records[0].projects[0].image = 'javascript:alert(1)';
  unsafe.records[0].projects[1].image = 'https://example.com/a".png';
  unsafe.links[1].name = '<img src=x onerror=alert(1)>';
  unsafe.projects[0].name = unsafe.links[1].name;
  const by = files(buildBrand(unsafe)), all = Object.entries(by).filter(([path]) => path.endsWith('.html')).map(([, html]) => html).join('\n');
  assert.ok(!/javascript:|<img src=x/.test(all) && all.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(!/<script/i.test(all));
  assert.ok(!JSON.stringify(by).includes('javascript:') && !('ada/bare/brand/index.json' in by));
});

test('a node without artwork gets no page, and no artwork at all means no brand folder', () => {
  const by = files(buildBrand(input()));
  assert.ok(!Object.keys(by).some(path => path.includes('bare')), 'Bare has no artwork');
  const none = buildBrand(input({ publication: { projects: [], profiles: {} }, records: [], curated: [] }));
  assert.deepEqual([none.files, none.agency, none.pointers.size], [[], null, 0]);
  const claimed = [];
  buildBrand(input({ claim: slug => claimed.push(slug) }));
  assert.deepEqual(claimed.sort(), ['ada/brand', 'ada/loom/brand', 'brand']);
});

test('brand is a reserved slug that never moves an issued one', () => {
  assert.equal(assignSlugs([{ entity: 'a', base: 'brand' }]).get('a'), 'brand-2');
  const slugs = assignSlugs([{ entity: 'a', base: 'brand' }, { entity: 'b', base: 'loom' }], new Map([['b', 'old-loom']]));
  assert.deepEqual([slugs.get('a'), slugs.get('b')], ['brand-2', 'old-loom']);
});

test('retired Artizen artwork is excluded, and the committed list is clean', () => {
  const retired = `${CANOPY_BASE}assets/DecentCanopy_Artifact_Season7.webp`;
  assert.throws(() => icons([{ ...icon, url: retired }]), /Invalid brand asset/);
  assert.throws(() => icons([{ ...icon, url: `${CANOPY_BASE}assets/artizen-banyan.webp` }]), /Invalid brand asset/);
  assert.throws(() => icons([{ ...icon, url: 'https://example.com/qart-icon.webp' }]), /Invalid brand asset/);

  const dirty = input();
  dirty.publication.profiles['loom.decentagency.eth'].artwork.avatar.local = 'assets/ens-projects/artizen-banyan-avatar.webp';
  dirty.records[0].avatar = `https://gateway.pinata.cloud/ipfs/${cid}/DecentCanopy_Artifact_Season7.png`;
  const found = JSON.parse(files(buildBrand(dirty))['brand/index.json']).assets;
  assert.ok(!found.some(a => /artizen|season7|banyan/i.test(JSON.stringify(a))), 'no retired file is listed');
  assert.ok(found.some(a => a.id === 'ens:loom.decentagency.eth:header'));

  const committed = JSON.parse(readFileSync(new URL('../data/brand-assets.json', import.meta.url), 'utf8'));
  const list = curatedAssets(committed);
  assert.equal(list.length, committed.assets.length);
  assert.ok(list.every(a => a.role === 'icon' && a.preview.startsWith(`${CANOPY_BASE}assets/`) && !/artizen|season7|banyan/i.test(a.preview)));
});
