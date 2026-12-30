// DecentCity layer for the Planning Office: every other Canopy creator's neighborhood,
// floating beside the highway. Buildings reuse the Office campus builder and City art.
import * as T from 'three';
import { buildCampus } from './campus-buildings.js';
import { campusStructure, LOTS_PER_CULDESAC } from './project-campus.js';
import { branchPath, constructionLabel, courts, islandAnchor, streetTint } from './streets.js';
import { defaultNeighborhood, parseDesign, parseNeighborhood, starterDesign } from './block-design.js';
import { routePoint } from './construction-model.js';
import * as art from './city-art.js';
import { liveBoardItems, repositoryWork, workCounts } from './city-connections.js';

const gateway = url => url?.replace(/^https:\/\/ipfs\.io\/ipfs\//, 'https://gateway.pinata.cloud/ipfs/') || '';
const SALE = '#ffd793';

// Design files are deployed beside the page, so a merged edit appears with the next deploy.
async function readDesign(file, parse, fallback) {
  try {
    const response = await fetch(new URL(`../${file}`, import.meta.url), { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const source = await response.text();
    return { file, source, design: parse(source) };
  } catch (error) {
    return { file, design: fallback, error: error.message };
  }
}

function canvasTexture(canvas) {
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
export function label(title, detail, color, width) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = detail ? 220 : 150;
  const ctx = canvas.getContext('2d');
  roundRect(ctx, 6, 6, 1012, canvas.height - 12, 40);
  ctx.fillStyle = '#100e1de6';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = 'bold 76px system-ui';
  ctx.fillText(title, 512, 100, 960);
  if (detail) {
    ctx.fillStyle = '#e8dfc9';
    ctx.font = '44px system-ui';
    ctx.fillText(detail, 512, 172, 960);
  }
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: canvasTexture(canvas), depthTest: false, transparent: true }));
  sprite.renderOrder = 5;
  sprite.scale.set(width, width * canvas.height / 1024, 1);
  return sprite;
}

// A two-sided street sign: avatar, creator name and project count.
function streetSign(street, tint) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 400;
  const ctx = canvas.getContext('2d');
  function paint(avatar) {
    const gradient = ctx.createLinearGradient(0, 0, 1024, 400);
    gradient.addColorStop(0, '#1d2f3f');
    gradient.addColorStop(1, '#2a1d3c');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1024, 400);
    ctx.lineWidth = 14;
    ctx.strokeStyle = tint;
    ctx.strokeRect(7, 7, 1010, 386);
    ctx.save();
    ctx.beginPath();
    ctx.arc(200, 200, 140, 0, 2*Math.PI);
    ctx.fillStyle = tint;
    ctx.fill();
    ctx.clip();
    if (avatar) ctx.drawImage(avatar, 60, 60, 280, 280);
    else {
      ctx.fillStyle = '#10202c';
      ctx.font = 'bold 170px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText([...street.name][0]?.toUpperCase() || '✦', 200, 262);
    }
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff6df';
    ctx.font = 'bold 92px system-ui';
    ctx.fillText(street.name, 380, 190, 610);
    ctx.fillStyle = tint;
    ctx.font = '50px system-ui';
    const count = street.projects.length;
    ctx.fillText(`STREET · ${count} ${count === 1 ? 'project' : 'projects'}`, 380, 270, 610);
  }
  paint(null);
  const texture = canvasTexture(canvas);
  if (street.avatar) {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => { paint(image); texture.needsUpdate = true; };
    image.src = gateway(street.avatar);
  }
  const sign = new T.Group();
  const material = new T.MeshBasicMaterial({ map: texture });
  for (const side of [0, Math.PI]) {
    const face = new T.Mesh(new T.PlaneGeometry(36, 14), material);
    face.position.set(0, 13, side ? -.7 : .7);
    face.rotation.y = side;
    sign.add(face);
  }
  const board = new T.Mesh(new T.BoxGeometry(38, 16, 1.2), new T.MeshLambertMaterial({ color: '#22324a' }));
  board.position.y = 13;
  sign.add(board);
  for (const x of [-16, 16]) {
    const post = new T.Mesh(new T.CylinderGeometry(.6, .8, 14, 8), new T.MeshLambertMaterial({ color: '#d9c6a0' }));
    post.position.set(x, 6, 0);
    sign.add(post);
  }
  return sign;
}

function skyway(group, from, to, tint) {
  const lift = new T.Vector3(0, 70, 0);
  const curve = new T.CubicBezierCurve3(from, from.clone().lerp(to, .25).add(lift), from.clone().lerp(to, .75).add(lift), to);
  const path = new T.Line(new T.BufferGeometry().setFromPoints(curve.getPoints(80)),
    new T.LineDashedMaterial({ color: tint, dashSize: 6, gapSize: 5, transparent: true, opacity: .75 }));
  path.computeLineDistances();
  group.add(path);
  const packets = [0, .33, .66].map(offset => {
    const packet = new T.Mesh(new T.IcosahedronGeometry(2.2, 1), new T.MeshBasicMaterial({ color: tint }));
    group.add(packet);
    return { packet, offset };
  });
  return time => {
    for (const { packet, offset } of packets) packet.position.copy(curve.getPoint((time*.07 + offset) % 1));
  };
}

function landmass(group, from, to, look) {
  const dx = to.x - from.x, dz = to.z - from.z, length = Math.hypot(dx, dz);
  const lawn = new T.Mesh(new T.CylinderGeometry(46, 46, 1, 32), new T.MeshLambertMaterial({ color: look.lawn }));
  lawn.position.set(from.x + dx/2, -.3, from.z + dz/2);
  lawn.scale.set(1, 1, Math.max(1, length/92));
  lawn.rotation.y = Math.atan2(dx, dz);
  group.add(lawn);
  art.islandRock(group, from.x + dx/2, from.z + dz/2, 42, 46, look.accent);
}

// One island per creator. Nothing here changes the highway or its campuses.
// `live` is the hourly City connections feed: open issues and pull requests raise cranes on their building.
export async function creatorCity(snapshot, { routeEnd = 1, onError = () => {}, live = null } = {}) {
  if (snapshot?.version !== 1 || !Array.isArray(snapshot.streets)) throw new Error('Unsupported City snapshot.');
  const group = new T.Group(), targets = [], places = [], streets = [], motion = [], saleSigns = [];
  group.name = 'decent-city-layer';
  const islands = snapshot.streets.filter(street => street.island !== null && street.id !== snapshot.host);
  await Promise.all(islands.map(async street => {
    const tint = streetTint(street.slot), anchor = islandAnchor(street.island);
    const [hood, ...blocks] = await Promise.all([
      readDesign(street.neighborhood, parseNeighborhood, defaultNeighborhood(tint)),
      ...street.projects.map(item => readDesign(item.block, parseDesign, starterDesign(item, tint, item.slot)))
    ]);
    const look = hood.design, plan = courts(street.projects, LOTS_PER_CULDESAC, anchor.bearing);
    const root = new T.Group();
    root.position.set(anchor.x, anchor.y, anchor.z);
    group.add(root);
    const world = (x, y, z) => new T.Vector3(anchor.x + x, anchor.y + y, anchor.z + z);
    // The free entrance faces the highway; both forks use the other two.
    const gap = -anchor.side*Math.PI/3, door = { x: Math.sin(gap), z: -Math.cos(gap) };
    const entry = { ...street, tint, look, hood, anchor, center: world(0, 0, 0) };
    // Stepping inside frames every court, seen low from just off the front door.
    const xs = plan.map(court => court.x), zs = plan.map(court => court.z);
    const mid = { x: (Math.min(...xs) + Math.max(...xs))/2, z: (Math.min(...zs) + Math.max(...zs))/2 };
    const reach = Math.max(...plan.map(court => Math.hypot(court.x - mid.x, court.z - mid.z))) + 90;
    entry.focus = { target: world(mid.x, 8, mid.z), distance: Math.max(175, reach*2), elevation: .55,
      azimuth: Math.atan2(door.x, door.z) + anchor.side*.55 };
    streets.push(entry);
    const ground = { lawn: '#407864', ...look };
    for (const [index, court] of plan.entries()) {
      art.courtGreen(root, court.x, court.z, look, street.projects.length === 1);
      art.islandRock(root, court.x, court.z, 66, 84 + 22*Math.sin(street.slot*3 + index), look.accent);
      motion.push({ near: world(court.x, 0, court.z), move: art.streetLife(root, court.x, court.z, tint) });
      if (court.parent >= 0) {
        landmass(root, plan[court.parent], court, ground);
        art.boulevard(root, branchPath(plan[court.parent], court), 0, 0);
      }
      for (const lot of court.lots) {
        const item = street.projects.find(project => project.id === lot.id), block = blocks[street.projects.indexOf(item)];
        const project = { ...item, color: item.color || tint };
        const repo = item.repository ? [item.repository] : [], work = repositoryWork(live, item.repository);
        const site = { project, items: liveBoardItems(live, repo), index: street.slot, phase: 'Design study' };
        const model = campusStructure(site, { repositories: item.evidence ? [item.evidence] : [] });
        const campus = new T.Group();
        buildCampus(campus, site, model, { promenade: false });
        campus.rotation.y = -lot.angle;
        campus.position.set(lot.x, .5, lot.z);
        const scale = Math.min(.57, 49 / Math.max(1, model.height), 45 / (model.width + 38));
        campus.scale.setScalar(scale);
        root.add(campus);
        const place = { ...item, street: entry, block, work, stage: constructionLabel(model), position: world(lot.x, 0, lot.z),
          focus: { target: world(lot.x, 14, lot.z), distance: 150, elevation: .5, azimuth: entry.focus.azimuth } };
        place.art = art.replaceArt(campus, null, block.design);
        const crane = model.buildCranes ? art.crane(campus, model) : null;
        const front = art.streetFront(campus, model.width, project.color, place, () => {},
          message => onError(message));
        let sale = null;
        // A live Base offer raises the Supporter card and its price sign; either one buys in one press.
        place.raiseStand = offer => {
          // The name tag rises over a live price sign so neither hides the other.
          tag.position.y = tagY + (offer ? 14 : 0);
          if (!offer) { if (sale) sale.stand.visible = false; return; }
          if (!sale) {
            sale = art.supporterStand(campus, model.width, offer.image, undefined,
              () => onError(`${item.name}: Supporter artwork unavailable. The offer stays on its gold card.`));
            // On the curb's right end, in front of the building, where visitors walk past it.
            sale.stand.position.set(24, 0, 21);
            sale.stand.userData.layerPick = { kind: 'buy', place };
            saleSigns.push({ holder: sale, near: entry.center });
          }
          if (sale.sign) {
            sale.stand.remove(sale.sign);
            sale.sign.material.map.dispose();
            sale.sign.material.dispose();
          }
          sale.stand.visible = true;
          sale.sign = label(`◇ ${offer.price}`, `Supporter #${offer.tokenId} · press to buy`, SALE, 30 / scale);
          sale.sign.position.set(0, 33, 0);
          sale.sign.userData.layerPick = { kind: 'buy', place };
          sale.stand.add(sale.sign);
        };
        motion.push({ animate: time => { place.art.userData.animate(time); crane?.(time); front?.(time);
          if (sale) { sale.animate(time); sale.stand.rotation.y = time*.5; } } });
        campus.userData.layerPick = { kind: 'place', place };
        const speaker = campus.getObjectByName('street-speaker'), stand = campus.getObjectByName('supporter-stand');
        if (speaker) speaker.userData.layerPick = { kind: 'listen', place };
        if (stand) stand.userData.layerPick = { kind: 'place', place, section: 'edition' };
        const tag = label(item.name, [place.stage.split(' · ')[0], workCounts(work)].filter(Boolean).join(' · '), project.color, 46);
        const tagY = Math.max(30, model.height*scale + 18);
        tag.position.set(lot.x, tagY, lot.z);
        tag.userData.layerPick = { kind: 'place', place };
        root.add(tag);
        places.push(place);
        if (block.error) onError(`${item.name}: ${block.file} could not be read (${block.error}). Showing its starter design.`);
      }
    }
    if (hood.error) onError(`${street.name}: ${hood.file} could not be read (${hood.error}). Showing the default neighborhood.`);
    const sign = streetSign(street, tint);
    sign.position.set(door.x*58, 0, door.z*58);
    sign.rotation.y = Math.atan2(door.x, door.z);
    root.add(sign);
    const banner = label(`✦ ${street.name}`, 'DecentCity neighborhood', tint, 120);
    banner.position.set(0, 96, 0);
    root.add(banner);
    // Any part of the island steps inside it; buildings and speakers keep their own nearer picks.
    root.userData.layerPick = { kind: 'street', street: entry };
    targets.push(root);
    entry.banner = banner;
    // The skyway lands on the highway's guide line, level with the island's front door.
    const road = routePoint(Math.max(0, Math.min(routeEnd, -(anchor.z + door.z*70) / 110)));
    const lane = new T.Vector3(road.x + anchor.side*30, road.y - 18, road.z);
    motion.push({ animate: skyway(group, world(door.x*70, 2, door.z*70), lane, tint) });
  }));
  streets.sort((a, b) => a.island - b.island);
  const zs = streets.map(street => street.center.z);
  const overview = {
    target: new T.Vector3(0, -40, streets.length ? (Math.min(...zs) + Math.max(...zs))/2 : -400),
    distance: Math.max(1250, (streets.length ? Math.max(...zs) - Math.min(...zs) : 0) * .9 + 650), elevation: 1.25, azimuth: .35
  };
  function update(time, camera) {
    // The neighborhood banner is for finding a street from afar; up close it would cover the buildings.
    for (const street of streets) street.banner.visible = camera.position.distanceTo(street.center) > 520;
    // Price signs are for shoppers on the street; from afar they would crowd the skyline.
    for (const { holder, near } of saleSigns) if (holder.sign) holder.sign.visible = camera.position.distanceTo(near) < 700;
    for (const item of motion) {
      if (item.move) item.move(time, camera.position.distanceTo(item.near) < 900);
      else item.animate(time);
    }
  }
  return { group, targets, places, streets, overview, update };
}
