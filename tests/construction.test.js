import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { constructionSites, siteMetrics, flightStep, routePoint, pastCameraOffset, nearestAngle, wheelZoom, FLIGHT_BOUNDS, snapshotFreshness } from '../js/construction-model.js';

const item = (id, status = 'Todo', extra = {}) => ({ id, title: id, fields: { Status: status, Kind: 'Task', Workstream: 'Shared work', ...extra } });
test('cranes follow explicit board activity and footprint follows workload, never inferred completion', () => {
  assert.equal(siteMetrics([item('a')]).cranes, 1);
  assert.equal(siteMetrics([item('a', 'Done')]).cranes, 0);
  assert.equal(siteMetrics([item('a', 'Blocked')]).phase, 'Access restricted');
  assert.equal(siteMetrics([item('a', 'Blocked')]).active, 0);
  assert.equal(siteMetrics([item('a', 'In Progress')]).cranes, 2);
  const large = siteMetrics(Array.from({ length: 25 }, (_, i) => item(`${i}`, 'In Progress')));
  assert.equal(large.cranes, 6);
  assert.ok(large.scale > siteMetrics([item('a')]).scale);
  const barelyStarted = siteMetrics(Array.from({ length: 25 }, (_, i) => item(`${i}`)));
  assert.equal(barelyStarted.cranes, 1, 'a large backlog is not a busy construction site');
});
test('road destinations are projects; shared checkpoints stay inside Town Hall with dates intact', () => {
  const items = [item('late', 'Todo', { Kind: 'Milestone', Start: '2027-01-01' }),
    item('early', 'In Progress', { Kind: 'Milestone', Target: '2026-10-23' }),
    item('undated', 'Todo', { Kind: 'Milestone', Horizon: 'Now' }),
    item('task'), item('private', 'Todo', { Workstream: '' })];
  const sites = constructionSites(items);
  assert.equal(sites.length, 1);
  assert.equal(sites[0].project.repository, 'A-Decent-Agency/a-decent-agency.github.io');
  assert.equal(sites[0].items.find(item => item.id === 'early').fields.Target, '2026-10-23');
  assert.equal(sites[0].items.find(item => item.id === 'late').fields.Start, '2027-01-01');
  assert.ok(sites[0].aliases.includes('early'));
  assert.ok(sites[0].aliases.includes('workstream:Shared work'));
  assert.deepEqual(sites.flatMap(site => site.items.map(item => item.id)).sort(), items.map(item => item.id).sort());
  assert.ok(sites[0].planningItems.includes('private'));
  assert.ok(sites.every((site, i) => site.position.z === -i * FLIGHT_BOUNDS.spacing));
});
test('shared checkpoint changes update Town Hall workload without creating robot-language exits', () => {
  const original = [item('mile', 'Todo', { Kind: 'Milestone', Start: '2026-11-01' }), item('task')];
  const first = constructionSites(original);
  const changed = structuredClone(original);
  changed[0].fields.Status = 'Done'; changed[0].fields.Start = '2026-12-01';
  changed.push(item('new-mile', 'In Progress', { Kind: 'Milestone', Start: '2026-10-23' }));
  const second = constructionSites(changed);
  assert.equal(first[0].cranes, 1);
  assert.equal(second.length, 1);
  assert.equal(second[0].active, 1);
  assert.equal(second[0].items.find(item => item.id === 'mile').fields.Start, '2026-12-01');
});
test('free steering stays in the route corridor and progress cannot escape its endpoints', () => {
  let state = { progress: 0, x: 0, y: 0 };
  for (let i = 0; i < 1000; i++) state = flightStep(state, new Set(['w', 'd', 'e', 'shift']), .05, 10);
  assert.deepEqual(state, { progress: 9, x: FLIGHT_BOUNDS.lateral, y: FLIGHT_BOUNDS.vertical });
  for (let i = 0; i < 1000; i++) state = flightStep(state, new Set(['s', 'a', 'q']), .05, 10);
  assert.deepEqual(state, { progress: 0, x: -FLIGHT_BOUNDS.lateral, y: -FLIGHT_BOUNDS.vertical });
  assert.deepEqual(flightStep({ progress: 0, x: 0, y: 0 }, new Set(['w']), 100, 5), flightStep({ progress: 0, x: 0, y: 0 }, new Set(['w']), .05, 5));
  assert.equal(Math.abs(routePoint(0).z), 0);
  assert.equal(routePoint(2).z, -220);
  assert.equal(flightStep({ progress: 0, x: 0, y: 0 }, new Set(['w']), .05, 0).progress, 0);
});
test('past camera stands behind the route and faces the archive while retaining orbit distance', () => {
  const radius = 210, target = { x: 0, y: 10, z: 360 };
  const offset = pastCameraOffset(radius, 0, .28);
  assert.ok(offset.z < 0, 'camera starts on the route side of the archive');
  assert.ok(target.z + offset.z > 0, 'camera stays behind the starting route');
  assert.ok(offset.y > 0);
  assert.ok(Math.abs(Math.hypot(offset.x, offset.y, offset.z) - radius) < 1e-9);
  const orbit = pastCameraOffset(radius, Math.PI / 2, .28);
  assert.ok(orbit.x > 0);
  assert.ok(Math.abs(orbit.z) < 1e-12);
});
test('free-roam wheel zoom stays gentle for trackpad bursts and still moves for mouse notches', () => {
  let swipe = 1;
  for (let i = 0; i < 30; i++) swipe *= wheelZoom({ deltaY: 10 });
  assert.ok(swipe > 1.2 && swipe < 1.6, `a 30-event trackpad swipe zooms ${swipe.toFixed(2)}×`);
  const notch = wheelZoom({ deltaY: 100 });
  assert.ok(notch > 1.08 && notch < 1.2);
  assert.ok(Math.abs(wheelZoom({ deltaY: -100 }) * notch - 1) < 1e-12, 'in and out are symmetric');
  assert.equal(wheelZoom({ deltaY: 5000 }), notch, 'a runaway delta is capped');
  assert.equal(wheelZoom({ deltaY: 3, deltaMode: 1 }), wheelZoom({ deltaY: 48 }), 'line deltas count as pixels');
  assert.ok(wheelZoom({ deltaY: 10, ctrlKey: true }) > wheelZoom({ deltaY: 10 }), 'pinch deltas are tiny, so they count more');
});
test('free-roam flights turn the short way round', () => {
  for (const [from, to] of [[7.5, .4], [-9, 1], [.2, 6.2], [1, 1]]) {
    const angle = nearestAngle(from, to), turns = (angle - to) / (Math.PI * 2);
    assert.ok(Math.abs(angle - from) <= Math.PI + 1e-9);
    assert.ok(Math.abs(turns - Math.round(turns)) < 1e-9, 'same heading as the goal');
  }
});
test('real public snapshot remains the sole source, with no omissions or private-detail reconstruction', async () => {
  const snapshot = JSON.parse(await readFile(new URL('../data/project.json', import.meta.url)));
  const original = structuredClone(snapshot);
  const sites = constructionSites(snapshot.items);
  assert.ok(sites.every(site => site.project));
  assert.equal(sites.filter(site => site.type === 'milestone' || site.type === 'workstream').length, 0);
  assert.equal(sites.reduce((count, site) => count + site.total, 0), snapshot.items.length);
  assert.deepEqual(sites.flatMap(site => site.items.map(item => item.id)).sort(), snapshot.items.map(item => item.id).sort());
  for (const site of sites) for (const entry of site.items.filter(item => item.private)) {
    assert.equal(entry.repository, '');
    assert.equal(entry.body, '');
  }
  assert.deepEqual(snapshot, original, 'grouping does not rewrite, reorder or mutate original board records');
  const filtered = snapshot.items.filter(item => item.fields.Kind === 'Milestone');
  const filteredSites = constructionSites(filtered);
  assert.deepEqual(filteredSites.flatMap(site => site.items.map(item => item.id)).sort(), filtered.map(item => item.id).sort());
  assert.ok(filteredSites.every(site => /^(project:|entity:)/.test(site.id)));
});
test('freshness describes last changed snapshot, not a false real-time guarantee', () => {
  const now = Date.parse('2026-10-23T12:00:00Z');
  assert.match(snapshotFreshness('2026-10-23T11:00:00Z', now), /Recent/);
  assert.match(snapshotFreshness('2026-10-20T11:00:00Z', now), /over a day/);
  assert.match(snapshotFreshness('invalid', now), /unavailable/);
  assert.match(snapshotFreshness('2027-10-20T11:00:00Z', now), /invalid/);
});
