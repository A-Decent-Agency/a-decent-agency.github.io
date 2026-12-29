import test from 'node:test';
import assert from 'node:assert/strict';
import { branchPath, cityBounds, cityPlan, courts, canopyURL, constructionLabel } from '../js/streets.js';
import { LOTS_PER_CULDESAC, campusStructure } from '../js/project-campus.js';

test('each fork up to a full Canopy record preserves prior addresses, including projects without repositories', () => {
  const projects = Array.from({ length: 20 }, (_, id) => ({ id, name: 'Untitled' }));
  let previous = [];
  for (let count = 1; count <= projects.length; count++) {
    const plan = courts(projects.slice(0, count), LOTS_PER_CULDESAC);
    assert.equal(plan.length, Math.ceil(count / 3));
    const lots = plan.flatMap(c => c.lots);
    assert.deepEqual(lots.slice(0, -1), previous);
    assert.deepEqual(lots.map(l => l.id), projects.slice(0, count).map(p => p.id));
    assert.equal(new Set(lots.map(l => `${l.x}:${l.z}`)).size, count);
    for (const court of plan) for (const lot of court.lots) {
      assert.ok(Math.abs(Math.hypot(lot.x - court.x, lot.z - court.z) - 41) < .001);
    }
    previous = lots;
  }
});

const street = (id, count) => ({ id, projects: Array.from({ length: count }, (_, i) => ({
  id: `${id}:${i}`, key: `local-${i}`, name: 'Untitled'
})) });

test('a fifth creator, reordering, renames and withdrawal do not move other identities', () => {
  const original = [street('a', 1), street('b', 1), street('c', 8), street('d', 1)];
  const pinned = cityPlan(original, LOTS_PER_CULDESAC);
  const addresses = plan => new Map(plan.flatMap(s => s.courts.flatMap(c =>
    c.lots.map(p => [p.id, [s.x + p.x, s.z + p.z]]))));
  const before = addresses(pinned);
  const updated = street('c', 10);
  updated.projects.reverse();
  updated.projects[4].name = 'Renamed';
  const next = cityPlan([street('e', 1), updated, original[0], original[3], original[1]], LOTS_PER_CULDESAC, pinned);
  const after = addresses(next);
  for (const [id, point] of before) assert.deepEqual(after.get(id), point);
  assert.notDeepEqual(after.get('a:0'), after.get('e:0'));
  updated.projects = updated.projects.filter(p => p.id !== 'c:1');
  const withdrawn = addresses(cityPlan([updated], LOTS_PER_CULDESAC, next));
  assert.equal(withdrawn.size, 9);
  assert.ok(!withdrawn.has('c:1'));
  for (const [id, point] of withdrawn) assert.deepEqual(point, after.get(id));
});

test('short keys are local, but canonical identities and pinned addresses must be unique', () => {
  const a = street('a', 1), b = street('b', 1);
  const plan = cityPlan([a, b], LOTS_PER_CULDESAC);
  assert.notEqual(plan[0].projects[0].id, plan[1].projects[0].id);
  assert.throws(() => cityPlan([a, { ...b, projects: a.projects }], LOTS_PER_CULDESAC), /Duplicate City project/);
  assert.throws(() => cityPlan([a, street('a', 0)], LOTS_PER_CULDESAC), /duplicate City identity/);
  assert.throws(() => cityPlan([a, b], LOTS_PER_CULDESAC, [a, { ...b, slot: 0 }]), /duplicate pinned address/);
  assert.throws(() => cityPlan([street('c', 21)], LOTS_PER_CULDESAC), /at most 20/);
});

test('fully occupied streets keep courts separate and fork roads clear of the three lots', () => {
  const plan = cityPlan(Array.from({ length: 12 }, (_, i) => street(`creator-${i}`, 20)), LOTS_PER_CULDESAC);
  const bounds = cityBounds(plan), centers = [];
  for (const s of plan) for (const court of s.courts) {
    const x = s.x + court.x, z = s.z + court.z;
    assert.ok(Math.hypot(x - bounds.x, z - bounds.z) + 66 <= bounds.radius);
    for (const prior of centers) assert.ok(Math.hypot(prior.x - x, prior.z - z) >= 132);
    centers.push({ x, z });
    if (court.parent < 0) continue;
    const parent = s.courts[court.parent];
    for (const p of branchPath(parent, court)) for (const lot of [...court.lots, ...parent.lots]) {
      assert.ok(Math.hypot(p.x - lot.x, p.z - lot.z) > 22);
    }
  }
});

test('artwork and an active profile do not award delivered floors or completed milestones', () => {
  const project = { repository: 'creator/demo', image: 'art.webp', status: 'active' };
  const site = { project, items: [], index: 0 };
  const study = campusStructure(site, { repositories: [] });
  assert.match(constructionLabel(study), /No Office progress/);
  assert.equal(study.deliveredFloors, 0);
  const model = campusStructure(site, { repositories: [{ repository: project.repository, versions: [{}],
    structures: [{ kind: 'level', name: 'Stage', open: 1, closed: 1, closures: { completed: 1 } }] }] });
  assert.match(constructionLabel(model), /1 receipt-backed version · 0\/1 milestone/);
});

test('the return link carries a Canopy entity, not the display name or a repository', () => {
  const id = 'decent-project:0x123:office-dlang';
  const url = new URL(canopyURL(id));
  assert.equal(url.searchParams.get('entity'), id);
  assert.equal(url.searchParams.get('details'), '1');
  assert.equal(new URL(canopyURL()).searchParams.has('entity'), false);
});
