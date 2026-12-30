import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { agentBrief, motifs, parseDesign, parseNeighborhood, starterDesign } from '../js/block-design.js';
import { readDesign } from '../scripts/city-blocks.mjs';
import { readBook } from '../scripts/city-addresses.mjs';

const folder = name => readdirSync(new URL(`../${name}/`, import.meta.url))
  .filter(file => file.endsWith('.json')).map(file => `${name}/${file}`);

test('every deed has a valid design file with a working local editor destination', () => {
  const deeds = readBook().streets.flatMap(street => [street.neighborhood, ...street.projects.map(lot => lot.block)]);
  assert.equal(new Set(deeds).size, deeds.length);
  // Reclaimed lots leave their old file reserved, so the folders may hold more than the book.
  const files = [...folder('neighborhoods'), ...folder('blocks')];
  for (const file of deeds) assert.ok(files.includes(file), `${file} is missing`);
  for (const file of files) {
    const design = readDesign(file, new Set());
    assert.equal(design.error, undefined, `${file}: ${design.error}`);
    assert.equal(new URL(design.editor).pathname, new URL(`../${file}:1`, import.meta.url).pathname);
    assert.equal(design.github, null);
  }
});

test('the studio brief includes the validated draft, never unrecognized fields', () => {
  const design = { motif: 'gallery', accent: '#00abcc', parts: [] };
  const file = 'blocks/dlang.json';
  const brief = agentBrief(file, JSON.stringify(design, null, 2));
  assert.ok(brief.includes(file) && brief.includes(JSON.stringify(design)));
  assert.throws(() => agentBrief(file, JSON.stringify({ ...design, description: 'hidden' })), /unsupported/);
  const look = { ground: 'island', centerpiece: 'fire', accent: '#ffaa00' };
  const hood = agentBrief('neighborhoods/gustavito.json', JSON.stringify(look));
  assert.match(hood, /DecentCity neighborhood\. Change only neighborhoods\/gustavito\.json/);
  assert.ok(hood.includes(JSON.stringify(look)));
});

test('only a published file receives a GitHub proposal link; no arbitrary path inputs', () => {
  const published = new Set(['blocks/dlang.json']);
  assert.equal(readDesign('blocks/dlang.json', published).github,
    'https://github.com/A-Decent-Agency/a-decent-agency.github.io/edit/main/blocks/dlang.json');
  for (const file of ['../README.md', 'blocks/../README.md', 'scripts/city-blocks.mjs', 'neighborhoods/a.json.js']) {
    assert.throws(() => readDesign(file, published), /Not a City design file/);
  }
});

test('a neighborhood changes only its ground, centerpiece and accent', () => {
  const look = { ground: 'island', centerpiece: 'crystal', accent: '#7fd3ff' };
  assert.deepEqual(parseNeighborhood(JSON.stringify(look)), look);
  assert.throws(() => parseNeighborhood(JSON.stringify({ ...look, ground: 'lava' })), /Choose a ground/);
  assert.throws(() => parseNeighborhood(JSON.stringify({ ...look, centerpiece: 'script' })), /Choose a centerpiece/);
  assert.throws(() => parseNeighborhood(JSON.stringify({ ...look, accent: 'url(x)' })), /RRGGBB/);
  for (const key of ['slot', 'name', 'parts']) {
    assert.throws(() => parseNeighborhood(JSON.stringify({ ...look, [key]: 1 })), /unsupported/);
  }
});

test('a newcomer’s starter block is a valid design themed by its published words', () => {
  const roots = starterDesign({ name: 'Regen Good Roots', description: 'Making individuals growing together' }, '#2f9e6a', 4);
  assert.deepEqual(parseDesign(JSON.stringify(roots)), { motif: 'greenhouse', accent: '#2f9e6a', parts: [] });
  assert.equal(starterDesign({ name: 'Zq' }, '#2f9e6a', 4).motif, motifs[4]);
});

test('custom geometry fits its own lot throughout rotation and cannot change identity or evidence', () => {
  const design = { motif: 'custom', accent: '#123456', parts: [] };
  const part = { shape: 'box', color: '#ddecff', at: [17, 6, 0], size: [8, 12, 8] };
  const parse = patch => parseDesign(JSON.stringify({ ...design, parts: [{ ...part, ...patch }] }));
  assert.deepEqual(parse({}).parts, [part]);
  assert.throws(() => parse({ spin: true }), /including rotation/);
  assert.throws(() => parse({ at: [0, 50, 0] }), /height/);
  assert.throws(() => parse({ shape: 'script' }), /choose/);
  assert.throws(() => parse({ color: 'url(image)' }), /RRGGBB/);
  assert.throws(() => parse({ at: [0, null, 0] }), /three numbers/);
  for (const key of ['id', 'website', 'evidence', 'edition', 'editor']) {
    assert.throws(() => parseDesign(JSON.stringify({ ...design, [key]: 'changed' })), /unsupported/);
  }
  assert.throws(() => parseDesign(JSON.stringify({ ...design, parts: Array(49).fill(part) })), /48/);
});
