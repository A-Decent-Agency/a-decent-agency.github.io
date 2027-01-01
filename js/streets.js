import { angleOffsets } from './project-campus.js';

// Canopy creator-records.js validates at most 20 projects per publication.
export const MAX_PROJECTS = 20;
const pilot = [[-156, 45, -Math.PI/2], [0, 132, Math.PI], [0, -39, 0], [156, 45, Math.PI/2]];
const tints = ['#83e5e2', '#ff987e', '#85e8b2', '#cfabff', '#ffc979', '#ef9ad2'];
export const streetTint = slot => tints[slot % tints.length];

// Rehearse growth on the first free north-facing frontier address, clear of real streets.
export function practiceSlot(streets) {
  const taken = new Set(streets.map(street => street.slot));
  let slot = pilot.length;
  while (taken.has(slot)) slot += 8;
  return slot;
}

function anchor(slot) {
  if (slot < pilot.length) return pilot[slot];
  // Eight sectors per ring leave clearance even with all seven courts occupied.
  const index = slot - pilot.length, bearing = index % 8 * Math.PI/4;
  const radius = 500 * (1 + Math.floor(index / 8));
  return [radius * Math.sin(bearing), 45 - radius * Math.cos(bearing), bearing];
}

// Reserve both forks before either opens. Never turn an occupied lot into a road.
export function courts(projects, capacity, bearing = 0) {
  if (capacity !== 3 || projects.length > MAX_PROJECTS) throw new Error('Expected three-lot courts and at most 20 projects.');
  const plan = [];
  for (const [index, project] of projects.entries()) {
    const slot = project.slot ?? index;
    if (!Number.isInteger(slot) || slot < 0 || slot >= MAX_PROJECTS) throw new Error('Invalid project address.');
    const court = Math.floor(slot / capacity);
    while (plan.length <= court) {
      const i = plan.length, depth = Math.floor(Math.log2(i + 1)), count = 2 ** depth;
      const row = angleOffsets(count, depth === 1 ? 224 : (count - 1) * 140);
      const across = row[i - count + 1], out = depth ? 83 + (depth - 1)*136 : 0;
      const x = across*Math.cos(bearing) + out*Math.sin(bearing);
      const z = across*Math.sin(bearing) - out*Math.cos(bearing);
      plan.push({ x, z, parent: Math.floor((i-1)/2), lots: [] });
    }
    const angle = slot % capacity * 2 * Math.PI / capacity;
    const { x, z, lots } = plan[court];
    lots.push({ ...project, angle, x: x + 41*Math.sin(angle), z: z - 41*Math.cos(angle) });
  }
  // A creator who has not published a project yet still owns the home court.
  if (!plan.length) plan.push({ x: 0, z: 0, parent: -1, lots: [] });
  return plan;
}

// A pin contains only identity and slot. A removed entry never brings its record back.
function assign(entries, pins) {
  const old = new Map(pins.map((pin, index) => [pin.id, pin.slot ?? index]));
  const ids = new Set(entries.map(entry => entry.id));
  if (ids.size !== entries.length || [...ids].some(id => !id)) throw new Error('Missing or duplicate City identity.');
  if (old.size !== pins.length || new Set(old.values()).size !== pins.length ||
      [...old.values()].some(slot => !Number.isSafeInteger(slot) || slot < 0)) {
    throw new Error('Invalid or duplicate pinned address.');
  }
  const taken = new Set([...ids].filter(id => old.has(id)).map(id => old.get(id)));
  let next = 0;
  return entries.map(entry => {
    if (old.has(entry.id)) return { ...entry, slot: old.get(entry.id) };
    while (taken.has(next)) next++;
    return { ...entry, slot: next++ };
  });
}

export function cityPlan(streets, capacity, pins = streets) {
  const byCreator = new Map(pins.map(street => [street.id, street.projects]));
  const ids = streets.flatMap(street => street.projects.map(p => p.id));
  if (new Set(ids).size !== ids.length) throw new Error('Duplicate City project identity.');
  return assign(streets, pins).map(street => {
    const [x, z, bearing] = anchor(street.slot);
    const projects = assign(street.projects, byCreator.get(street.id) || []);
    return { ...street, x, z, tint: streetTint(street.slot), projects,
      courts: courts(projects, capacity, bearing) };
  });
}

// Office layer: islands alternate sides of the highway and grow outward, away from the road.
// The home court never moves; a full 20-project neighborhood stays within ±285 along the road.
export const ISLAND_OFFSET = 560, ISLAND_PITCH = 330, ISLAND_LEVEL = -46;
export function islandAnchor(order) {
  if (!Number.isSafeInteger(order) || order < 0) throw new Error('Invalid island order.');
  const side = order % 2 ? 1 : -1;
  return { side, x: side*ISLAND_OFFSET, y: ISLAND_LEVEL, z: -240 - order*ISLAND_PITCH, bearing: side*Math.PI/2 };
}

export function cityBounds(plan) {
  const points = plan.flatMap(street => street.courts.map(c => ({ x: street.x + c.x, z: street.z + c.z, r: 70 })));
  points.push({ x: 0, z: 0, r: 255 });
  const midpoint = key => (Math.min(...points.map(p => p[key] - p.r)) + Math.max(...points.map(p => p[key] + p.r))) / 2;
  const x = midpoint('x'), z = midpoint('z');
  return { x, z, radius: Math.max(...points.map(p => Math.hypot(p.x-x, p.z-z) + p.r)) };
}

// Reach each roundabout through a gap between buildings, even on a full court.
export function branchPath(from, to) {
  function approach(a, b) {
    const heading = Math.atan2(b.x - a.x, a.z - b.z);
    const step = 2*Math.PI/3;
    const gap = (Math.floor(heading/step) + .5)*step;
    return [[26, 0], [37, 0], [49, .14], [59, .35], [66, .8]].map(([r, turn]) => {
      const angle = gap + (heading - gap)*turn;
      return { x: a.x + r*Math.sin(angle), z: a.z - r*Math.cos(angle) };
    });
  }
  return [...approach(from, to), ...approach(to, from).reverse()];
}

export function constructionLabel(model) {
  const delivered = model.deliveredFloors;
  if (!model.observation) return 'Design study · No Office progress feed for this project';
  const stages = model.levels.length + model.grounds.length;
  return [
    delivered && `${delivered} receipt-backed version${delivered === 1 ? '' : 's'}`,
    stages && `${model.finishedCount}/${stages} milestone structures complete`,
    !delivered && !stages && 'Design study · No version or milestone evidence yet'
  ].filter(Boolean).join(' · ');
}

// A world's share name is its neighborhood file, which keeps its address when the creator is renamed.
export function worldSlug(street) {
  return /^neighborhoods\/([a-z0-9][a-z0-9-]{0,62})\.json$/.exec(street?.neighborhood ?? '')?.[1] ?? '';
}
export function worldLink(href, slug) {
  const url = new URL(href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('city', '1');
  if (slug) url.searchParams.set('world', slug);
  return url.href;
}

export function canopyURL(id, directory) {
  if (id && directory?.version === 1 && Array.isArray(directory.links)) {
    const link = directory.links.find(item => item?.entity === id);
    const parts = typeof link?.slug === 'string' ? link.slug.split('/') : [];
    const kind = id.startsWith('decent-project:') ? 'project' : 'creator';
    if (link?.kind === kind && parts.length === (kind === 'creator' ? 1 : 2) &&
        parts.every(s => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(s))) {
      return `https://decentagency.space/go/${link.slug}/`;
    }
  }
  const url = new URL('https://thejollylama.github.io/DecentCanopy/?canopy=creators&view=1');
  if (id) {
    url.searchParams.set('entity', id);
    url.searchParams.set('focus', '1');
    url.searchParams.set('details', '1');
  }
  return url.href;
}
