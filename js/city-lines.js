// Who builds what in Decent City: people lines from avatars to the buildings they work on, and a
// contract layer of breathing ENS/ETH beacons above the worlds, linking every app that uses them.
import * as T from 'three';
import { PEOPLE_KINDS } from './city-connections.js';
import { label } from './canopy-neighborhoods.js';
import { routePoint } from './construction-model.js';

export const CONTRACT_KINDS = {
  use: { icon: '⚙️', color: '#e5c583', label: 'Uses it' },
  deployment: { icon: '🚀', color: '#71e6d0', label: 'Deployed it' },
  edition: { icon: '◇', color: '#aa8bea', label: 'Supporter edition' },
  payroll: { icon: '◇', color: '#ee92af', label: 'Payroll' },
  offer: { icon: '🛒', color: '#ffd793', label: 'Live Supporter offer' }
};
const KINDS = Object.keys(PEOPLE_KINDS);
const lower = value => String(value || '').toLowerCase();
const hash = text => {
  let value = 2166136261;
  for (const char of String(text)) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return (value >>> 0) / 2 ** 32;
};
const avatarURL = url => url && /^https:\/\/avatars\.githubusercontent\.com\//.test(url) ? `${url}${url.includes('?') ? '&' : '?'}s=96` : '';

// One texture per person, shared by every badge of theirs.
function badgeTexture(person, tint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d'), texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const paint = image => {
    ctx.clearRect(0, 0, 128, 128);
    ctx.beginPath(); ctx.arc(64, 64, 60, 0, Math.PI * 2);
    ctx.fillStyle = '#100e1d'; ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = tint; ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.arc(64, 64, 52, 0, Math.PI * 2); ctx.clip();
    if (image) ctx.drawImage(image, 12, 12, 104, 104);
    else {
      ctx.fillStyle = tint; ctx.font = 'bold 64px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText([...person.login][0]?.toUpperCase() || '✦', 64, 68);
    }
    ctx.restore();
    texture.needsUpdate = true;
  };
  paint(null);
  const source = avatarURL(person.avatar);
  if (source) {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => paint(image);
    image.src = source;
  }
  return texture;
}

function arc(from, to, lift) {
  const up = new T.Vector3(0, lift, 0);
  return new T.CubicBezierCurve3(from, from.clone().lerp(to, .25).add(up), from.clone().lerp(to, .75).add(up), to);
}
function line(curve, color, { dashed = false, opacity = .8, points = 40 } = {}) {
  const material = dashed ? new T.LineDashedMaterial({ color, dashSize: 7, gapSize: 5, transparent: true, opacity })
    : new T.LineBasicMaterial({ color, transparent: true, opacity });
  const object = new T.Line(new T.BufferGeometry().setFromPoints(curve.getPoints(points)), material);
  if (dashed) object.computeLineDistances();
  return object;
}

// Where things stand: creator buildings by repository, then the highway campuses, then each world's sign.
export function cityAnchors(city, scene, host) {
  const repositories = new Map(), creators = new Map();
  for (const place of city.places) if (place.repository) repositories.set(lower(place.repository), { point: place.position.clone().add(new T.Vector3(0, 36, 0)), street: place.street, place });
  (scene.sites || []).forEach((site, index) => {
    const repository = lower(site.project?.repository), point = scene.campusPoint(index);
    if (repository && point && !repositories.has(repository)) repositories.set(repository, { point: point.clone().add(new T.Vector3(0, 46, 0)), street: null, site });
  });
  for (const street of city.streets) creators.set(street.id, { point: street.center.clone().add(new T.Vector3(0, 132, 0)), street });
  // The host's own projects are the highway, so their badge flies above the Planning Office at its start.
  const office = repositories.get('a-decent-agency/a-decent-agency.github.io')?.point;
  if (host) creators.set(host, { point: (office?.clone() ?? new T.Vector3(routePoint(0).x, routePoint(0).y, routePoint(0).z)).add(new T.Vector3(0, 110, 0)), street: null, host: true });
  return { repositories, creators };
}

// People lines. Island creators fly in from their world's badge; everyone else gathers in a small
// crew ring above each building they work on, one line per kind of connection.
export function peopleLayer(feed, anchors) {
  const group = new T.Group(), targets = [], textures = new Map(), edges = [];
  group.name = 'decent-city-people';
  const people = new Map(feed.people.map(person => [lower(person.login), person]));
  const texture = person => {
    if (!textures.has(person.login)) textures.set(person.login, badgeTexture(person, person.creator ? '#ffd793' : '#71e6d0'));
    return textures.get(person.login);
  };
  const badges = new Map(), rings = new Map(), packets = [];
  const badge = (person, point, size, world) => {
    const sprite = new T.Sprite(new T.SpriteMaterial({ map: texture(person), transparent: true, depthWrite: false }));
    sprite.scale.set(size, size, 1);
    sprite.position.copy(point);
    sprite.renderOrder = 4;
    sprite.userData.layerPick = { kind: 'person', person };
    sprite.userData.streets = new Set(world ? [world] : []);
    group.add(sprite);
    targets.push(sprite);
    return sprite;
  };
  for (const edge of feed.edges) {
    if (!edge.repository || !PEOPLE_KINDS[edge.kind]) continue;
    const person = people.get(lower(edge.person)), target = anchors.repositories.get(lower(edge.repository));
    if (!person || !target) continue;
    const home = anchors.creators.get(person.creator), kind = KINDS.indexOf(edge.kind);
    const streets = new Set([target.street, home?.street].filter(Boolean));
    let from, curve;
    if (home && !home.host) {
      // A creator's own world badge, with a long arc to the building.
      from = badges.get(person.login) ?? badge(person, home.point, 26, home.street);
      badges.set(person.login, from);
      const start = from.position.clone().add(new T.Vector3((kind - 2) * 2.5, 0, 0));
      curve = arc(start, target.point.clone().add(new T.Vector3((kind - 2) * 1.5, 0, 0)), 60 + kind * 16);
    } else {
      const key = `${lower(edge.repository)}|${lower(person.login)}`;
      if (!rings.has(key)) {
        const crew = [...rings.keys()].filter(item => item.startsWith(`${lower(edge.repository)}|`)).length;
        const angle = crew * 2.39996 + hash(edge.repository) * Math.PI * 2, radius = 16 + 5 * Math.sqrt(crew);
        rings.set(key, badge(person, target.point.clone().add(new T.Vector3(Math.cos(angle) * radius, 34 + (crew % 3) * 7, Math.sin(angle) * radius)), 9, target.street));
      }
      from = rings.get(key);
      curve = arc(from.position.clone(), target.point.clone(), 6 + kind * 5);
    }
    const object = line(curve, PEOPLE_KINDS[edge.kind].color, { opacity: home && !home.host ? .85 : .7, points: home && !home.host ? 64 : 16 });
    object.userData.streets = streets;
    group.add(object);
    edges.push({ object, edge, person, streets });
    for (const item of streets) from.userData.streets.add(item);
    if (home && !home.host) {
      const packet = new T.Mesh(new T.SphereGeometry(1.6, 10, 8), new T.MeshBasicMaterial({ color: PEOPLE_KINDS[edge.kind].color }));
      packet.userData.streets = streets;
      group.add(packet);
      packets.push({ packet, curve, offset: hash(edge.person + edge.repository + edge.kind) });
    }
  }
  // Inside a world, only the lines that touch it stay lit.
  function focus(street) {
    for (const object of group.children) object.visible = !street || object.userData.streets?.has(street);
  }
  function update(time) {
    for (const { packet, curve, offset } of packets) if (packet.visible) packet.position.copy(curve.getPoint((time * .06 + offset) % 1));
  }
  const edgesOf = login => edges.filter(item => lower(item.person.login) === lower(login)).map(item => item.edge);
  return { group, targets, update, focus, edges, edgesOf, count: edges.length };
}

// Contracts float high above the worlds they connect, each line running down to a building or a person.
export function contractLayer(feed, anchors, { icon }) {
  const group = new T.Group(), targets = [], nodes = new Map(), beacons = [];
  group.name = 'decent-city-contracts';
  group.visible = false;
  const map = new T.TextureLoader().load(icon);
  map.colorSpace = T.SRGBColorSpace;
  const people = new Map(feed.people.map(person => [lower(person.login), person]));
  const ends = new Map();
  for (const contract of feed.contracts) {
    const list = [];
    for (const link of contract.links) {
      const target = anchors.repositories.get(lower(link.repository));
      if (target) list.push({ point: target.point, street: target.street, kind: CONTRACT_KINDS[link.kind] ? link.kind : 'use', what: link.repository, role: link.role });
    }
    ends.set(contract.address, list);
  }
  for (const edge of feed.edges) {
    if (!edge.contract || !ends.has(edge.contract)) continue;
    const person = people.get(lower(edge.person)), home = anchors.creators.get(person?.creator);
    if (home) ends.get(edge.contract).push({ point: home.point, street: home.street, kind: 'payroll', what: person.login, role: `Payroll · ${edge.state}` });
  }
  for (const contract of feed.contracts) {
    const list = ends.get(contract.address);
    if (!list.length) continue;
    const centre = list.reduce((sum, end) => sum.add(end.point), new T.Vector3()).divideScalar(list.length);
    const top = Math.max(...list.map(end => end.point.y)), angle = hash(contract.address) * Math.PI * 2, spread = 50 + hash(contract.name) * 110;
    const point = new T.Vector3(centre.x + Math.cos(angle) * spread, top + 210 + hash(contract.address + 'y') * 90, centre.z + Math.sin(angle) * spread);
    const node = { contract, point, group: new T.Group(), lines: [], streets: new Set(), ends: [] };
    const beacon = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false }));
    beacon.scale.set(24, 24, 1);
    beacon.position.copy(point);
    beacon.renderOrder = 6;
    beacon.userData.layerPick = { kind: 'contract', contract, node };
    const name = label(contract.label || contract.name, contract.name !== contract.label ? contract.name : '', '#e5c583', 64);
    name.position.copy(point).add(new T.Vector3(0, 22, 0));
    name.userData.layerPick = beacon.userData.layerPick;
    node.group.add(beacon, name);
    group.add(node.group);
    targets.push(beacon, name);
    beacons.push({ beacon, name, phase: hash(contract.address) * 6 });
    nodes.set(contract.address, node);
    for (const end of list) connect(node, end);
  }
  function connect(node, end) {
    const object = line(arc(node.point, end.point, -40), CONTRACT_KINDS[end.kind].color, { dashed: true, opacity: .75 });
    object.userData.streets = new Set(end.street ? [end.street] : []);
    node.group.add(object);
    node.lines.push(object);
    node.ends.push(end);
    if (end.street) node.streets.add(end.street);
    return object;
  }
  // Live Supporter offers found on Base add a line from the building to the listings contract.
  const offers = new Map();
  function offer(place, address) {
    const node = nodes.get(lower(address)), key = `${place.street.id}:${place.key ?? place.id}`;
    if (!node || offers.has(key)) return;
    offers.set(key, connect(node, { point: place.position.clone().add(new T.Vector3(0, 36, 0)), street: place.street, kind: 'offer', what: place.name, role: 'Live Supporter offer' }));
  }
  function focus(street) {
    for (const node of nodes.values()) {
      const near = !street || node.streets.has(street);
      node.group.visible = near;
      for (const object of node.lines) object.visible = !street || object.userData.streets.has(street);
    }
  }
  function update(time, camera) {
    for (const { beacon, name, phase } of beacons) {
      const breath = 1 + .09 * Math.sin(time * 1.7 + phase);
      beacon.scale.set(24 * breath, 24 * breath, 1);
      beacon.material.opacity = .78 + .22 * Math.sin(time * 1.7 + phase);
      name.visible = camera.position.distanceTo(beacon.position) < 1100;
    }
  }
  return { group, targets, update, focus, offer, nodes, count: nodes.size };
}
