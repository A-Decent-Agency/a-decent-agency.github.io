import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { agentBrief, parseDesign } from '../js/block-design.js';
import { pilotKeys, blockFile, readBlock } from '../scripts/city-blocks.mjs';

test('each assigned block has one valid design and a working local editor destination', () => {
  const files = readdirSync(new URL('../blocks/', import.meta.url)).filter(file => file.endsWith('.json'));
  const assigned = pilotKeys.map(blockFile);
  assert.deepEqual(assigned.sort(), files.map(name => `blocks/${name}`).sort());
  for (const key of pilotKeys) {
    const block = readBlock(key, new Set());
    assert.equal(block.error, undefined);
    assert.ok(block.design, `${block.file}: ${block.error}`);
    assert.equal(new URL(block.editor).pathname, new URL(`../${block.file}:1`, import.meta.url).pathname);
    assert.equal(block.github, null);
  }
});

test('the studio brief includes the validated draft, never unrecognized fields', () => {
  const design = { motif: 'gallery', accent: '#00abcc', parts: [] };
  const file = blockFile('office-dlang');
  const brief = agentBrief(file, JSON.stringify(design, null, 2));
  assert.ok(brief.includes(file) && brief.includes(JSON.stringify(design)));
  assert.throws(() => agentBrief(file, JSON.stringify({ ...design, description: 'hidden' })), /unsupported/);
});

test('only a published file receives a GitHub proposal link; no arbitrary path inputs', () => {
  const published = new Set(['blocks/dlang.json']);
  assert.equal(readBlock('office-dlang', published).github,
    'https://github.com/A-Decent-Agency/a-decent-agency.github.io/edit/main/blocks/dlang.json');
  assert.throws(() => readBlock('../README.md', published), /No pilot lot/);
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
