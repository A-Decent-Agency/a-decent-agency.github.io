import * as THREE from 'three';
import { LEVEL_HEIGHT, SATELLITE_WIDTH } from './project-campus.js';
import { buildCivicLandmark } from './civic-landmarks.js';
import { buildTrainingLandmark } from './training-landmark.js';
import { buildWidgetLandmark } from './widget-landmarks.js';
import { PROJECT_MURALS } from './site-identities.js';

function block(group, x, y, z, w, h, d, color, glass = false) {
  group.userData.buildingBlocks.push({ x, y: y + h / 2, z, w, h, d, color, glass });
}
function batchBlocks(group) {
  for (const glass of [false, true]) {
    const blocks = group.userData.buildingBlocks.filter(block => block.glass === glass);
    if (!blocks.length) continue;
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: glass, opacity: glass ? .68 : 1 }), blocks.length);
    const transform = new THREE.Object3D();
    for (const [index, block] of blocks.entries()) {
      transform.position.set(block.x, block.y, block.z);
      transform.scale.set(block.w, block.h, block.d); transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix); mesh.setColorAt(index, new THREE.Color(block.color));
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere(); group.add(mesh);
  }
  delete group.userData.buildingBlocks;
}
function tree(group, x, z, size = 1) {
  block(group, x, 1, z, .7, 3 * size, .7, '#6d4c43');
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(2.7 * size, 0), new THREE.MeshLambertMaterial({ color: '#3d987d' }));
  crown.position.set(x, 5 * size, z); group.add(crown);
}
function terrace(group, width, y, color) {
  block(group, 0, y, 0, width + 3, 1.1, 24, '#e6d8be');
  block(group, 0, y + 1.1, 0, width, .8, 21, color);
  for (const x of [-width / 2 + 3, width / 2 - 3]) {
    const planter = new THREE.Mesh(new THREE.IcosahedronGeometry(2, 0), new THREE.MeshLambertMaterial({ color: '#42b88e' }));
    planter.position.set(x, y + 3, 7); group.add(planter);
  }
}
const STEEL = '#e0b867', SLAB = '#4f5768';
// Only credited completed closures clad bays; decorative frontages never change this evidence.
function skeletonBox(group, cx, y, cz, w, h, d, bays, clad, finished, color) {
  block(group, cx, y, cz, w, .5, d, finished ? '#e6d8be' : SLAB);
  if (finished) {
    block(group, cx, y + .5, cz, w - .6, h - 1, d - .6, color, true);
    for (let x = cx - w / 2 + 2; x < cx + w / 2 - 1; x += 4) block(group, x, y + 2, cz + d / 2 - .2, 1.6, Math.max(1, h - 4), .2, '#fae5a0');
    block(group, cx, y + h - .5, cz, w, .5, d, color);
    return;
  }
  const bay = w / bays;
  for (let i = 0; i <= bays; i++) for (const z of [cz - d / 2, cz + d / 2]) block(group, cx - w / 2 + i * bay, y + .5, z, .45, h - .5, .45, STEEL);
  for (const x of [cx - w / 2, cx + w / 2]) block(group, x, y + .5, cz, .45, h - .5, .45, STEEL);
  for (const z of [cz - d / 2, cz + d / 2]) block(group, cx, y + h - .5, z, w, .45, .45, STEEL);
  for (const x of [cx - w / 2, cx + w / 2]) block(group, x, y + h - .5, cz, .45, .45, d, STEEL);
  for (let i = 0; i < clad; i++) {
    const x = cx - w / 2 + (i + .5) * bay;
    for (const z of [cz - d / 2, cz + d / 2]) block(group, x, y + .6, z, bay - .6, h - 1.4, .25, color, true);
  }
}
function road(group, x1, z1, x2, z2) {
  const length = Math.hypot(x2 - x1, z2 - z1);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(length, .3, 6), new THREE.MeshLambertMaterial({ color: '#3a4352' }));
  strip.position.set((x1 + x2) / 2, 1.3, (z1 + z2) / 2); strip.rotation.y = -Math.atan2(z2 - z1, x2 - x1); group.add(strip);
}
// Satellite towers ring fractal cul-de-sacs once a main tower is full; same bay rules as the main tower.
function buildSprawl(group, model, color) {
  for (const segment of model.roads || []) road(group, segment.x1, segment.z1, segment.x2, segment.z2);
  for (const bulb of model.culdesacs || []) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(bulb.radius, bulb.radius, .35, 24), new THREE.MeshLambertMaterial({ color: '#3a4352' }));
    disc.position.set(bulb.x, 1.35, bulb.z); group.add(disc);
    const island = new THREE.Mesh(new THREE.CylinderGeometry(bulb.radius * .35, bulb.radius * .35, .8, 16), new THREE.MeshLambertMaterial({ color: '#3d987d' }));
    island.position.set(bulb.x, 1.6, bulb.z); group.add(island);
  }
  for (const tower of model.towers || []) {
    block(group, tower.x, 1.2, tower.z, SATELLITE_WIDTH + 4, .6, 16, '#d0c8ae');
    for (const level of tower.levels) skeletonBox(group, tower.x, level.y, tower.z, level.width, LEVEL_HEIGHT - .4, 12, level.bays, level.cladBays, level.finished, color);
    if (tower.finished) block(group, tower.x, tower.top, tower.z, SATELLITE_WIDTH * .6, 2.5, 8, color);
  }
}
function buildSkeleton(group, model, color) {
  for (const level of model.levels.filter(level => !level.tower)) skeletonBox(group, 0, level.y, 0, level.width, LEVEL_HEIGHT - .4, 18, level.bays, level.cladBays, level.finished, color);
  buildSprawl(group, model, color);
  for (const structure of model.grounds) {
    const { x, z, size, height } = structure;
    block(group, x, 1.2, z, size + 3, .6, size + 3, '#d0c8ae');
    skeletonBox(group, x, 1.8, z, size, height, size * .8, Math.min(8, structure.bays), Math.min(8, structure.cladBays), structure.finished, color);
    if (structure.finished) block(group, x, 1.8 + height, z, size * .6, 2, size * .5, color);
  }
}
function buildPromenade(group, width, color, mural) {
  block(group, 0, 1, 39, width + 24, .65, 24, '#263c4c');
  block(group, 0, 1.7, 47, width + 24, .15, 1, '#71e6d0');
  block(group, 0, 1.7, 33, width + 24, .15, 1, color);
  for (const side of [-1, 1]) {
    const x = side * (width / 2 + 6);
    block(group, x, 1.7, 39, 8, .8, 10, '#b9cbd0');
    block(group, x, 2.5, 39, 6, 7, 7, '#6db9c8', true);
    block(group, x, 9.5, 39, 9, .6, 10, color);
    block(group, x, 2.5, 43, 6, .6, 1.5, '#e6d8be');
    for (const z of [30, 49]) {
      block(group, x + side * 5, 1.7, z, .5, 9, .5, '#afc7d5');
      block(group, x + side * 5, 10.7, z, 2.5, .6, 2.5, '#96fff0');
    }
    if (mural) block(group, side * 14.6, 1.7, 31, .8, 11, 1, color);
  }
  if (mural) {
    block(group, 0, 2.5, 31, 28.4, 10, .8, '#142535');
    block(group, 0, 12.5, 31, 30, .6, 1.5, '#96fff0');
  }
  block(group, 0, 1.7, 36, 28, .5, 3, '#9aafbc');
  for (let x = -width / 2; x <= width / 2; x += 6) {
    block(group, x, 1.75, 44, 2, .1, 2, '#8cb7c6');
  }
}
export function buildCampus(group, site, model, { promenade = true } = {}) {
  group.userData.buildingBlocks = [];
  const color = site.project?.color || '#8ba3bd', width = model.width;
  block(group, 0, 1, 0, width + 12, .9, 35, '#435566');
  block(group, 0, 2, 15, width + 10, .5, 5, '#d0c8ae');
  for (const x of [-width / 2 - 4, width / 2 + 4]) tree(group, x, 10);
  const helpers = { block, tree };
  const themed = buildTrainingLandmark(group, site, model, helpers)
    || buildCivicLandmark(group, site, model, helpers)
    || buildWidgetLandmark(group, site, model, helpers);
  for (let floor = 0; floor < model.floors; floor++) {
    const h = model.baseHeight / model.floors, y = 2 + floor * h;
    const delivered = floor < model.deliveredFloors;
    const tint = delivered ? color : '#60748b';
    const w = Math.max(10, width - floor * (model.form === 'tower' ? 1.8 : model.form === 'foundation' ? 5 : 0));
    block(group, 0, y, 0, w, h - .6, 20, tint, true);
    terrace(group, w, y + h - .6, model.form === 'foundation' ? '#326e53' : '#3e4c67');
    for (let x = -w / 2 + 2; x < w / 2; x += 5) {
      block(group, x, y + 2, 10.2, 2, Math.max(1, h - 4), .2, delivered ? '#fae5a0' : '#87e0e3');
    }
  }
  if (model.plannedFloors) {
    // Outlined proposal levels are distinct from solid receipt-backed delivery.
    for (let level = 0; level < model.plannedFloors; level++) {
      const y = 2 + model.proposalBase + level * 9, w = width - level * 1.5;
      const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, 8, 20)),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: .65 }));
      outline.position.set(0, y + 4, 0); group.add(outline);
      block(group, 0, y, 0, w, .35, 20, '#386b8a');
      for (const side of [-1, 1]) block(group, side * (w / 2 - 1), y + 1, 10, 1, 1, 1, color);
    }
    const motif = model.plan.motif;
    if (motif === 'observatory') {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshLambertMaterial({ color, wireframe: true }));
      dome.position.y = model.height + 3; group.add(dome);
      for (const x of [-width / 2, width / 2]) tree(group, x, -17, 1.3);
    } else if (motif === 'bridge' || motif === 'exchange') {
      for (const side of [-1, 1]) {
        block(group, side * 9, model.height + 2, 0, 2, 8, 3, color);
        block(group, side * 9, 2, 24, 8, 1, 10, color);
      }
      block(group, 0, model.height + 10, 0, 22, 1, 3, color);
      if (motif === 'bridge') block(group, 0, 3, 24, 26, .6, 4, color);
    } else if (motif === 'trail') {
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        block(group, Math.cos(a) * (width / 2 + 4), 2 + i * .6, Math.sin(a) * 17, 4, .5, 4, color);
      }
      block(group, 0, model.height + 2, 0, .6, 10, .6, color);
      block(group, 4, model.height + 8, 0, 8, 3, .4, color);
    } else if (motif === 'settlements') {
      for (const x of [-12, 0, 12]) {
        block(group, x, 2, 25, 8, 3, 8, '#386b8a');
        block(group, x, 5, 25, 6, .6, 6, color);
      }
      block(group, 0, model.height + 2, 0, width, 2, 24, color);
      for (const x of [-10, 0, 10]) block(group, x, model.height + 4, 0, 2, 7, 3, color);
    } else {
      for (const x of [-10, 0, 10]) {
        block(group, x, 3, 24, 7, 2, 6, color);
        block(group, x, 5, 23, 5, 3, .5, '#87e0e3');
      }
    }
  } else if (!themed && site.project?.repository === 'TheJollyLaMa/DecentVoyager') {
    const roof = model.baseHeight + 3;
    block(group, 0, roof, 0, 13, 1, 13, '#bfcbd6');
    const rocket = new THREE.Group();
    rocket.name = 'voyager-rocket-crown';
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 7, 12),
      new THREE.MeshBasicMaterial({ color: '#c8d6e2' }));
    body.position.y = 4.5; rocket.add(body);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3, 12),
      new THREE.MeshBasicMaterial({ color: '#f2d168' }));
    nose.position.y = 9.5; rocket.add(nose);
    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(1, 3, 3),
        new THREE.MeshBasicMaterial({ color: '#64dfb0' }));
      fin.position.set(side * 1.8, 2, 0); rocket.add(fin);
    }
    rocket.position.y = roof + 1; group.add(rocket);
  } else if (!themed && model.form === 'tower') {
    // Stage canopy, equalizer roofline and a plaza make the music campus recognizable.
    block(group, 0, 2, 24, width + 7, 2, 10, '#6a4c75');
    for (let x = -width / 2; x <= width / 2; x += 4) {
      block(group, x, model.height + 3, 0, 2, 3 + Math.abs(Math.sin(x)) * 9, 3, color);
    }
    block(group, 0, 11, 23, width + 10, 1, 13, color);
    for (const x of [-width / 2, width / 2]) block(group, x, 3, 23, 1, 9, 1, '#ecd6af');
  } else if (!themed && model.form === 'hall') {
    const gateway = site.project.repository.endsWith('/DecentHead');
    if (gateway) {
      for (const x of [-width / 2, width / 2]) block(group, x, 2, 0, 4, model.height + 8, 24, color);
      block(group, 0, model.height + 7, 0, width + 5, 3, 26, color);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(5, .65, 6, 24), new THREE.MeshLambertMaterial({ color: '#f4e4ac' }));
      ring.position.set(0, model.height + 10, 2); group.add(ring);
    } else {
      for (let x = -width / 2 + 3; x < width / 2; x += 7) {
        block(group, x, 4, 17, 6, 1, 8, '#e9af79');
        block(group, x, 2.5, 19, 5, 1.5, 2, '#825678');
        block(group, x - 2, 2, 20, .4, 3, .4, '#e7dcc1');
      }
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(0, width * .6, 7, 4), new THREE.MeshLambertMaterial({ color: '#8b5778' }));
      roof.scale.z = .55; roof.rotation.y = Math.PI / 4; roof.position.y = model.height + 6; group.add(roof);
    }
  } else if (!themed && model.form === 'foundation') {
    for (let i = 0; i < 4; i++) tree(group, -width / 2 + 4 + i * (width - 8) / 3, -15, 1.2);
  } else if (!themed && model.form === 'entrance') {
    for (const x of [-width / 2, width / 2]) block(group, x, 2, 0, 2, 22, 3, color);
    block(group, 0, 23, 0, width + 5, 2, 4, color);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color, transparent: true, opacity: .65 }));
    dome.position.set(0, 9, -3); group.add(dome);
  } else if (!themed) {
    block(group, 0, 2, 0, width * .7, .4, 18, '#386b8a');
    for (let x = -width / 3; x <= width / 3; x += 6) block(group, x, 2, 0, .35, .45, 18, '#98cadd');
    if (model.form === 'staging' && !model.levels?.length) {
      for (const x of [-9, 9]) {
        const dome = new THREE.Mesh(new THREE.SphereGeometry(6, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#bd9bd5', wireframe: true }));
        dome.position.set(x, 2, 0); group.add(dome);
      }
    }
  }
  if (model.levels?.length || model.grounds?.length) buildSkeleton(group, model, color);
  // Work in progress occupies a separate service yard, never the delivered version floors.
  const messy = model.messy;
  if (messy) {
    const x = width / 2 + 14;
    for (let i = 0; i < Math.min(8, Math.max(2, model.remaining.length)); i++) {
      block(group, x + (i % 2) * 5, 2, -10 + Math.floor(i / 2) * 5, 3.5, 2 + i % 3, 3.5, i % 2 ? '#b17c51' : '#7c86a7');
    }
    for (let y = 2; y < 18; y += 5) {
      block(group, x + 2, y, 8, 13, .4, 9, '#deba78');
      for (const side of [-1, 1]) block(group, x + 2 + side * 6, 2, 8, .4, 18, .4, '#deba78');
    }
    for (let z = -15; z <= 20; z += 7) block(group, x + 12, 2, z, .7, 2, 5, '#e6a15b');
  } else {
    for (const x of [-width / 2, 0, width / 2]) tree(group, x, -19, .8);
  }
  // Decorative civic frontage, independent of completed-issue bays and mint-receipt floors.
  if (promenade && !site.project?.entityId) buildPromenade(group, width, color, PROJECT_MURALS[site.project?.repository]);
  batchBlocks(group);
}
