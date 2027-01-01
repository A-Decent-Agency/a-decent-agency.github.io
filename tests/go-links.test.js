import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { buildGoLinks, goTarget, renderDirectory, renderPage, slugify } from '../scripts/go-links.mjs';
import { canopyURL } from '../js/streets.js';
import { renderTree } from '../scripts/agency-tree.mjs';
import { brandSlugs } from '../scripts/agency-brand.mjs';

const wallet = digit => `0x${digit.repeat(40)}`;
const creator = (digit, name, projects = []) => ({ record: { wallet: wallet(digit), name, projects }, publishedAt: `2026-12-0${digit}T00:00:00.000Z` });
const target = `https://thejollylama.github.io/DecentCanopy/?canopy=creators&view=1&entity=decent-creator:${wallet('1')}&details=1`;

test('slugs lowercase names, collapse everything else to hyphens and resolve collisions deterministically', () => {
  assert.equal(slugify('Joseph Goats'), 'joseph-goats');
  assert.equal(slugify('TheJollyLaMa'), 'thejollylama');
  assert.equal(slugify('  Café — Green Tea Hut #1! '), 'cafe-green-tea-hut-1');
  assert.equal(slugify('🌳🌳'), '');
  const joes = [creator('2', 'Joe!', [{ key: 'a', name: 'Same' }, { key: 'b', name: 'same' }]), creator('1', 'joe'), creator('3', '🌳')];
  const slugs = input => buildGoLinks({ creators: input }).manifest.links.map(link => [link.slug, link.entity]);
  const first = slugs(joes);
  assert.deepEqual(first.map(([slug]) => slug), ['joe', 'joe-2', 'joe-2/same', 'joe-2/same-2', 'creator-333333']);
  assert.equal(first[0][1], `decent-creator:${wallet('1')}`, 'the earliest publication wins the bare slug');
  assert.deepEqual(slugs([...joes].reverse()), first, 'input order does not matter');
  // A slug already issued (and maybe printed on a QR code) stays with its entity.
  const previous = { links: [{ slug: 'joe', entity: `decent-creator:${wallet('2')}` }] };
  const sticky = buildGoLinks({ creators: joes, previous }).manifest.links;
  assert.deepEqual(sticky.slice(0, 2).map(link => [link.slug, link.entity]),
    [['joe-2', `decent-creator:${wallet('1')}`], ['joe', `decent-creator:${wallet('2')}`]]);
  assert.equal(buildGoLinks({creators:[creator('2','Renamed')],previous}).manifest.links[0].slug,'joe');
});

test('redirects merge the visitor query and hash and stay inside the Canopy', () => {
  assert.equal(goTarget(target, '?ref=alice&entity=evil&view=2&canopy=artizen&details=0', '#map'), `${target}&ref=alice#map`);
  assert.equal(goTarget(target, '', ''), target);
  for (const outside of ['http://thejollylama.github.io/DecentCanopy/', 'https://evil.example/DecentCanopy/',
    'https://thejollylama.github.io/DecentCanopyEvil/', 'https://thejollylama.github.io/DecentCanopy/../evil/',
    'https://thejollylama.github.io@evil.example/DecentCanopy/', 'javascript:alert(1)', 'not a url']) {
    assert.equal(goTarget(outside, '?ref=x'), null, outside);
    assert.throws(() => renderPage({ slug: 'x', name: 'X', target: outside }));
  }
  const html = renderPage({ slug: 'x', name: '<img src=x onerror=alert(1)>', creator: 'A&B', target });
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt; by A&amp;B/);
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.match(html, new RegExp(`<link rel="canonical" href="${target.replaceAll('&', '&amp;').replace(/[.?]/g, '\\$&')}">`));
  assert.match(html, /<noscript><meta http-equiv="refresh" content="0; url=[^"?]+\?canopy=creators&amp;view=1&amp;entity=[^"&]+&amp;details=1"><\/noscript>/);
  assert.match(html, /a\.go\{[^}]*color:#ffffff;[^}]*text-decoration:none\}/);
  assert.match(html, /🌳/);
  // The inline script really redirects with the visitor's referral.
  let replaced = null;
  const script = /<script>([\s\S]*?)<\/script>/.exec(html)[1];
  vm.runInNewContext(script, { URL, URLSearchParams, location: { search: '?ref=alice', hash: '#top', replace: url => { replaced = url; } } });
  assert.equal(replaced, `${target}&ref=alice#top`);
});

test('the manifest has the shared shape and every committed link has its page', () => {
  const { manifest, pages } = buildGoLinks({ creators: [creator('1', 'Ada', [{ key: 'k-1', name: 'Loom' }, { key: 'bad key', name: 'Skip' }])],
    now: new Date('2026-12-31T00:00:00.000Z') });
  assert.deepEqual(manifest, { version: 1, generatedAt: '2026-12-31T00:00:00.000Z', links: [
    { slug: 'ada', kind: 'creator', name: 'Ada', entity: `decent-creator:${wallet('1')}`, target },
    { slug: 'ada/loom', kind: 'project', name: 'Loom', entity: `decent-project:${wallet('1')}:k-1`,
      target: `https://thejollylama.github.io/DecentCanopy/?canopy=creators&view=1&entity=decent-project:${wallet('1')}:k-1&details=1` }
  ] });
  assert.deepEqual(pages.map(page => page.path).sort(), ['ada/index.html', 'ada/loom/index.html']);
  assert.equal(buildGoLinks({ creators: [creator('1', 'Ada', [{ key: 'k-1', name: 'Loom' }])], previous: manifest }).manifest.generatedAt,
    manifest.generatedAt, 'an unchanged run keeps its timestamp, so the workflow commits nothing');

  const committed = JSON.parse(readFileSync(new URL('../go/index.json', import.meta.url), 'utf8'));
  const directory = readFileSync(new URL('../go/index.html', import.meta.url), 'utf8');
  const tree = JSON.parse(readFileSync(new URL('../go/tree.json', import.meta.url), 'utf8'));
  assert.equal(renderDirectory(committed,renderTree(tree),brandSlugs(tree)), directory);
  assert.deepEqual(Object.keys(committed), ['version', 'generatedAt', 'links', 'catalog', 'editions', 'discovered']);
  assert.equal(committed.version, 1);
  assert.ok(Number.isFinite(Date.parse(committed.generatedAt)));
  assert.equal(new Set(committed.links.map(link => link.slug)).size, committed.links.length);
  for (const link of committed.links) {
    const shared = canopyURL(link.entity, committed);
    assert.equal(shared, `https://decentagency.space/go/${link.slug}/`);
    assert.ok(directory.includes(`href="${shared}"`));
    assert.match(link.slug, link.kind === 'creator' ? /^[a-z0-9-]+$/ : /^[a-z0-9-]+\/[a-z0-9-]+$/);
    assert.match(link.entity, link.kind === 'creator' ? /^decent-creator:0x[0-9a-f]{40}$/ : /^decent-project:0x[0-9a-f]{40}:[\w-]{1,50}$/);
    assert.equal(link.target, `https://thejollylama.github.io/DecentCanopy/?canopy=creators&view=1&entity=${link.entity}&details=1`);
    assert.ok(readFileSync(new URL(`../go/${link.slug}/index.html`, import.meta.url), 'utf8').includes(JSON.stringify(link.target)), link.slug);
  }
});

test('each exact Base edition keeps its own entity, referral and seller pin across the issued route', () => {
  const {editions} = JSON.parse(readFileSync(new URL('../go/index.json', import.meta.url),'utf8'));
  assert.equal(new Set(editions.map(e => e.slug)).size, editions.length);
  assert.ok(editions.length>=21);
  for (const [i, edition] of editions.entries()) {
    const token = edition.entity.split(':').at(-1);
    if (i < 21) assert.equal(token,String(70+i));
    assert.match(edition.slug,new RegExp(`^[a-z0-9-]+/[a-z0-9-]+/supporter/${token}$`));
    assert.equal(edition.proposedENS,`${edition.slug.split('/').reverse().join('.')}.decentagency.eth`);
    const html = readFileSync(new URL(`../go/${edition.slug}/index.html`,import.meta.url),'utf8');
    const shelf = readFileSync(new URL(`../go/${edition.slug}/../index.html`,import.meta.url),'utf8');
    assert.ok(shelf.includes(`href="https://decentagency.space/go/${edition.slug}/"`));
    let url;
    vm.runInNewContext(/<script>([\s\S]*?)<\/script>/.exec(html)[1],{URL,URLSearchParams,location:{
      search:'?ref=alice&entity=other&holderOffer=0&offerMarket=market&focus=0',replace:value=>{url=new URL(value);}}});
    assert.equal(url.origin,'https://thejollylama.github.io');
    assert.equal(url.searchParams.get('entity'),`supporter-edition:8453:0xe63ec9f8228720baac2fd528c0a6d06b3dc5439b:${token}`);
    assert.deepEqual(['ref','holderOffer','offerMarket','focus'].map(k=>url.searchParams.get(k)),['alice','0','market','1']);
  }
  assert.equal(editions[18].slug,'coi/growecosystems/supporter/88');
  assert.equal(editions[20].slug,'thejollylama/qart-code/supporter/90');
});

test('signed names and repositories stay under their own project; redirect destinations never use them', () => {
  const project = { key: 'k', name: '<Orbit>', ens: 'orbit.eth', website: 'https://orbit.example/', repositories: ['https://github.com/team/orbit'] };
  const { manifest } = buildGoLinks({ creators: [creator('1', 'Ada', [project])] });
  const row = manifest.links[1], html = renderDirectory(manifest);
  assert.equal(row.declared.ens, project.ens);
  assert.match(html, /&lt;Orbit&gt;/);
  assert.match(html, /https:\/\/app.ens.domains\/orbit.eth/);
  assert.match(html, /https:\/\/github.com\/team\/orbit/);
  assert.equal(canopyURL(row.entity, manifest), 'https://decentagency.space/go/ada/orbit/');
  row.slug = 'ada/%2f';
  assert.equal(new URL(canopyURL(row.entity, manifest)).searchParams.get('entity'), row.entity);
});
