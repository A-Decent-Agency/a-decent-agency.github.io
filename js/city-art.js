import * as T from 'three';

function solid(parent, shape, color, x, y, z) {
  const object = new T.Mesh(shape, new T.MeshLambertMaterial({ color }));
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}
function box(parent, color, x, y, z, w, h, d) {
  return solid(parent, new T.BoxGeometry(w, h, d), color, x, y, z);
}
function cylinder(parent, color, x, y, z, r, h) {
  return solid(parent, new T.CylinderGeometry(r, r, h, 24), color, x, y, z);
}
function ring(parent, color, x, y, z, r, tube = .6, arc = 2*Math.PI) {
  return solid(parent, new T.TorusGeometry(r, tube, 6, 32, arc), color, x, y, z);
}
function repeat(parent, geometry, count, place, material = new T.MeshLambertMaterial()) {
  const mesh = new T.InstancedMesh(geometry, material, count);
  const transform = new T.Object3D();
  for (let i = 0; i < count; i++) {
    const color = place(transform, i);
    transform.updateMatrix();
    mesh.setMatrixAt(i, transform.matrix);
    mesh.setColorAt(i, new T.Color(color));
  }
  mesh.computeBoundingSphere();
  parent.add(mesh);
}
const shapes = {
  box: () => new T.BoxGeometry(),
  sphere: () => new T.SphereGeometry(.5, 12, 8),
  column: () => new T.CylinderGeometry(.5, .5, 1, 16),
  cone: () => new T.ConeGeometry(.5, 1, 16),
  ring: () => new T.TorusGeometry(.43, .07, 6, 32).scale(1, 1, 1/.14),
  crystal: () => new T.OctahedronGeometry(.5)
};
const gold = '#ffd793', dark = '#22324a', leaf = '#79d594';

// This replaceable group never contains the evidence-driven Office structure.
export function sculpture({ motif, accent, parts }) {
  const art = new T.Group(), moving = [];
  for (const { shape, at, size, color, spin } of parts) {
    const object = solid(art, shapes[shape](), color, ...at);
    object.scale.set(...size);
    if (spin) moving.push(object);
  }
  if (motif === 'mandala') {
    cylinder(art, dark, 0, 2.7, 0, 18, .7);
    ring(art, gold, 0, 3, 0, 17.5, .5).rotation.x = Math.PI/2;
    const shell = new T.IcosahedronGeometry(18, 1);
    const glass = solid(art, shell, accent, 0, 6, 0);
    Object.assign(glass.material, { transparent: true, opacity: .2, depthWrite: false });
    const frame = new T.LineSegments(new T.WireframeGeometry(shell), new T.LineBasicMaterial({ color: accent }));
    glass.add(frame);
    const petals = new T.Group();
    art.add(petals);
    moving.push(petals);
    for (let i = 0; i < 8; i++) {
      const a = i*Math.PI/4;
      const petal = ring(petals, i%2 ? '#ffb978' : gold, 6*Math.sin(a), 12, 6*Math.cos(a), 9, .45);
      petal.scale.x = .55;
      petal.rotation.set(-.55, a, 0, 'YXZ');
    }
    solid(petals, new T.OctahedronGeometry(5), gold, 0, 12, 0);
  } else if (motif === 'stage') {
    cylinder(art, dark, 0, 3, -6, 10, 1.6);
    repeat(art, new T.BoxGeometry(2.7, 1.3, 2.2), 36, (seat, i) => {
      const row = Math.floor(i/12), a = (i%12-5.5)*.18, radius = 15 + row*3;
      seat.position.set(radius*Math.sin(a), 3+row*1.25, radius*Math.cos(a)-6);
      seat.rotation.y = a;
      return row%2 ? gold : accent;
    });
    for (const z of [-12, -6]) ring(art, accent, 0, 4, z, 16, 1, Math.PI);
    for (const side of [-1, 1]) {
      box(art, dark, 12*side, 7, -1, 4, 9, 4);
      for (const y of [5, 9]) ring(art, gold, 12*side, y, 1, 1.3, .35);
    }
    for (let i = 0; i < 7; i++) {
      const a = (i+1)*Math.PI/8;
      solid(art, new T.IcosahedronGeometry(1.4), i%2 ? '#91eaf8' : gold, 16*Math.cos(a), 4+16*Math.sin(a), -5);
    }
  } else if (motif === 'directory') {
    for (const y of [5, 12, 19]) {
      const volume = new T.Group();
      volume.rotation.y = (y-12)*.04;
      art.add(volume);
      box(volume, '#fff0c0', 0, y+1, 0, 24, 4, 15);
      for (const offset of [-1.2, 3.2]) box(volume, accent, 0, y+offset, 0, 26, .7, 17);
      box(volume, y === 12 ? dark : accent, -12, y+1, 0, 2, 5, 17);
      box(volume, gold, 6, y+2, 7.9, 3.5, 6, .4);
    }
    const dial = ring(art, gold, 0, 28, 0, 7, .55);
    moving.push(dial);
  } else if (motif === 'greenhouse' || motif === 'tea') {
    const dome = solid(art, new T.SphereGeometry(13, 18, 9, 0, 2*Math.PI, 0, Math.PI/2), accent, 0, 3, 0);
    dome.material.wireframe = motif === 'tea';
    box(art, dark, 0, 6, 12, 5, 8, 2);
    for (const side of [-1, 1]) {
      box(art, '#ba754f', side*16, 3, 0, 5, 2, 30);
      for (let i = -2; i <= 2; i++) solid(art, new T.IcosahedronGeometry(2.6), leaf, side*16, 5, i*6);
    }
  } else if (motif === 'mosaic' || motif === 'language') {
    if (motif === 'mosaic') {
      repeat(art, new T.BoxGeometry(3.8, 3.8, 2), 49, (tile, index) => {
        const i = index%7, j = Math.floor(index/7);
        tile.position.set(i*4-12, j*4+5, 0);
        return (i*i+3*j+i*j)%5 < 2 ? dark : accent;
      });
    } else {
      for (let i = 0; i < 7; i++) {
        box(art, [accent, gold, '#e97b91'][i%3], i*5-15, 10, 0, 4, 12+i%3*5, 11).rotation.z = i === 6 ? -.24 : 0;
      }
    }
  } else if (motif === 'gallery') {
    for (const x of [-13, 0, 13]) {
      cylinder(art, '#fff4d4', x, 6, 0, 4, 9);
      solid(art, new T.OctahedronGeometry(4), accent, x, 14, 0);
    }
  } else if (motif === 'busker' || motif === 'gym') {
    for (const x of [-12, 12]) {
      if (motif === 'busker') {
        box(art, dark, x, 8, 16, 6, 12, 5);
        for (const y of [6, 11]) ring(art, accent, x, y, 19, 2, .4);
      } else {
        box(art, gold, x, 6, 17, 14, 1, 1);
        for (const side of [-5, 5]) cylinder(art, accent, x+side, 6, 17, 3, 2).rotation.z = Math.PI/2;
      }
    }
  } else if (motif === 'garden' || motif === 'canopy') {
    for (const x of [-15, 15]) {
      cylinder(art, '#81583d', x, 9, 14, 1, 15);
      solid(art, new T.IcosahedronGeometry(6), accent, x, 18, 14);
    }
  }
  art.userData.animate = time => {
    for (const object of moving) object.rotation.y = time * .65;
  };
  return art;
}

export function discard(parent, old) {
  parent.remove(old);
  old.traverse(object => {
    object.geometry?.dispose();
    object.material?.dispose();
    if (object.isInstancedMesh) object.dispose();
  });
}

export function replaceArt(group, old, design) {
  const next = sculpture(design);
  if (old) discard(group, old);
  group.add(next);
  return next;
}

// The highway's long promenade would cross a roundabout. Keep these props on the curb.
export function streetFront(group, width, color, place, render, onError) {
  const shade = solid(group, new T.CircleGeometry(1, 24), '#2b574f', 1, .15, 1);
  shade.rotation.x = -Math.PI/2;
  shade.scale.set(width/2+10, 21, 1);
  box(group, '#e7d6b5', 0, 1.9, 20, 33, .8, 6);
  box(group, color, 0, 2.4, 22, 33, .25, 1);
  const book = new T.Group(), speaker = new T.Group();
  group.add(book, speaker);
  book.name = 'project-book';
  book.position.set(-11, 2.3, 20);
  box(book, dark, 0, 1.8, 0, 2, 4, 2);
  for (const side of [-1, 1]) {
    const cover = box(book, color, side*2.1, 4.8, 0, 4.4, .7, 5.6);
    cover.rotation.set(.45, 0, side*.24);
    box(cover, '#fff1ce', 0, .6, 0, 3.8, .5, 5);
    for (const z of [-1, 0, 1]) box(cover, dark, 0, .9, z, 2.6, .1, .18);
  }
  speaker.position.set(11, 2.3, 20);
  speaker.name = 'street-speaker';
  speaker.userData.action = place.listen;
  box(speaker, dark, 0, 3.5, 0, 5, 7, 4);
  ring(speaker, color, 0, 3, 2, 1.6, .4);
  box(speaker, gold, 0, 5.8, 2, 3, .45, .2);
  if (!place.edition?.image) return;
  const { stand, animate } = supporterStand(group, width, place.edition.image, render, () => {
    group.remove(stand);
    onError(`${place.name}: Supporter artwork unavailable. Mint receipt retained.`);
  });
  stand.userData.action = place.showEdition;
  return animate;
}

// The Supporter card turns slowly on its post beside the building; without artwork it stays gold.
export function supporterStand(group, width, image, render = () => {}, onFail = () => {}) {
  const stand = new T.Group();
  stand.name = 'supporter-stand';
  stand.position.set(-width/2-11, 0, 4);
  group.add(stand);
  cylinder(stand, dark, 0, 6, 0, 1, 10);
  const card = box(stand, gold, 0, 19, 0, 18, 18, 1);
  if (image) new T.TextureLoader().load(image, texture => {
    texture.colorSpace = T.SRGBColorSpace;
    for (const side of [-1, 1]) {
      const face = new T.Mesh(new T.PlaneGeometry(16, 16), new T.MeshBasicMaterial({ map: texture }));
      face.position.z = side*.6;
      face.rotation.y = side < 0 ? Math.PI : 0;
      card.add(face);
    }
    render();
  }, undefined, () => { onFail(); render(); });
  return { stand, animate: time => { card.rotation.y = .45*Math.sin(time*.7); } };
}

export function crane(group, model) {
  const height = Math.max(30, model.height + 9);
  const mast = new T.Group();
  mast.position.set(model.width/2 + 14, 2, -7);
  group.add(mast);
  for (const x of [-1, 1]) box(mast, gold, x, height/2, 0, .6, height, .6);
  for (let y = 2; y < height; y += 4) box(mast, gold, 0, y, 0, .4, 4.5, .4).rotation.z = y%8 === 2 ? .47 : -.47;
  const boom = new T.Group();
  mast.add(boom);
  box(boom, gold, -7, height, 0, 32, 1.5, 1.5);
  box(boom, dark, 6, height-1, 0, 5, 4, 4);
  const cable = box(boom, dark, -20, height-5, 0, .4, 10, .4);
  const hook = box(boom, gold, -20, height-10, 0, 2, 2, 2);
  return time => {
    boom.rotation.y = Math.sin(time*.3)*.65;
    cable.scale.y = 1 + Math.sin(time)*.35;
    cable.position.y = height - 5*cable.scale.y;
    hook.position.y = height - 10*cable.scale.y;
  };
}

export function boulevard(scene, path, sx, sz) {
  const curve = new T.CatmullRomCurve3(path.map(p => new T.Vector3(sx+p.x, 0, sz+p.z)));
  for (const [width, elevation, tint] of [[5, .75, '#cbbd9d'], [4, .9, '#39455a'], [.22, 1.1, '#f6cf86']]) {
    const strip = solid(scene, new T.TubeGeometry(curve, 56, width, 8), tint, 0, elevation, 0);
    strip.scale.y = .12 / width;
  }
}

// Creator-chosen grounds keep the road ring, lot radius and the three entrances unchanged.
const grounds = {
  meadow: { edge: '#20374b', lawn: '#407864', curb: '#b7c2ad', walk: '#c8b995', bed: '#478877',
    crowns: [leaf, '#44957b', '#8dbd72', '#35997e'], trees: single => single ? 12 : 6, conifers: i => i % 4 === 3 },
  grove: { edge: '#1b3040', lawn: '#2d6450', curb: '#a6b89f', walk: '#b6a785', bed: '#357659',
    crowns: ['#2f8a5b', '#3fa06a', '#5cb877', '#257a55'], trees: () => 12, conifers: i => i % 3 !== 1 },
  plaza: { edge: '#2c3447', lawn: '#9b917f', curb: '#e1d6bf', walk: '#d2c4a4', bed: '#b4a88e',
    crowns: [leaf, '#8dbd72'], trees: () => 4 },
  island: { edge: '#2b83b4', lawn: '#d8c28c', curb: '#f0e4bb', walk: '#e2cf98', bed: '#5ea37a',
    crowns: ['#5cc28a', '#7fd39a', '#43a874'], trees: single => single ? 8 : 4, shore: 57 },
  dunes: { edge: '#59452f', lawn: '#c99f68', curb: '#e9d4a5', walk: '#dcc08a', bed: '#b38c57',
    crowns: ['#6fa86b', '#8fbf73'], trees: () => 4 }
};

function centerpiece(group, kind, accent) {
  cylinder(group, accent, 0, 2.5, 0, 9, .3);
  if (kind === 'fountain') {
    cylinder(group, '#d6e6ea', 0, 5, 0, 1.4, 5);
    cylinder(group, '#d6e6ea', 0, 7.6, 0, 4.6, .6);
    solid(group, new T.ConeGeometry(1.3, 4, 12), '#bff4ff', 0, 10, 0);
  } else if (kind === 'tree') {
    cylinder(group, '#7a5843', 0, 7.5, 0, 1.3, 10);
    for (const [cx, cy, cz, r, tint] of [[0, 16, 0, 6, leaf], [-3, 13, 2, 4.5, '#44957b'], [3, 13.5, -2, 4.5, '#8dbd72']]) {
      solid(group, new T.IcosahedronGeometry(r), tint, cx, cy, cz);
    }
    repeat(group, new T.SphereGeometry(.8, 8, 6), 8, (blossom, i) => {
      const a = i*Math.PI/4;
      blossom.position.set(Math.sin(a)*5, 15 + i%2*2, Math.cos(a)*5);
      return accent;
    });
  } else if (kind === 'crystal') {
    cylinder(group, dark, 0, 4.5, 0, .6, 4);
    solid(group, new T.OctahedronGeometry(4.5), accent, 0, 11, 0);
    ring(group, gold, 0, 11, 0, 6.5, .35).rotation.x = Math.PI/2;
  } else if (kind === 'stage') {
    cylinder(group, '#3b4a63', 0, 3.3, 0, 8.4, 1.4);
    ring(group, accent, 0, 4, -2, 6.5, .7, Math.PI);
    for (const side of [-6, 6]) solid(group, new T.SphereGeometry(1, 10, 8), gold, side, 5, 3);
  } else if (kind === 'fire') {
    repeat(group, new T.IcosahedronGeometry(1.1), 10, (stone, i) => {
      const a = i*Math.PI/5;
      stone.position.set(Math.sin(a)*4.5, 3.2, Math.cos(a)*4.5);
      return '#8b8f99';
    });
    for (const [h, r, tint] of [[7, 2.6, '#ff8a3d'], [5, 1.8, '#ffd36b'], [3.4, 1.1, accent]]) {
      solid(group, new T.ConeGeometry(r, h, 10), tint, 0, 2.7 + h/2, 0);
    }
  }
}

export function courtGreen(scene, x, z, look, single) {
  const ground = grounds[look.ground] ?? grounds.meadow, accent = look.accent;
  const group = new T.Group();
  group.position.set(x, 0, z);
  scene.add(group);
  cylinder(group, ground.edge, 0, -3, 0, 66, 5);
  if (ground.shore) cylinder(group, ground.edge, 0, -.18, 0, 66, .5);
  cylinder(group, ground.lawn, 0, 0, 0, ground.shore ?? 65, 1);
  cylinder(group, ground.curb, 0, .7, 0, 30, .5);
  cylinder(group, '#354255', 0, 1, 0, 27, .5);
  cylinder(group, ground.walk, 0, 1.35, 0, 17.5, .5);
  cylinder(group, ground.bed, 0, 1.6, 0, 16, .6);
  cylinder(group, '#243f55', 0, 2, 0, 10, 1);
  centerpiece(group, look.centerpiece, accent);
  repeat(group, new T.BoxGeometry(2, .1, .5), 36, (stripe, i) => {
    const a = i*Math.PI/18;
    stripe.position.set(Math.sin(a)*22, 1.3, Math.cos(a)*22);
    stripe.rotation.y = a;
    return '#ffeaa9';
  });
  repeat(group, new T.IcosahedronGeometry(1.3), 24, (flower, i) => {
    const a = i*Math.PI/12;
    flower.position.set(Math.sin(a)*13, 2.4, Math.cos(a)*13);
    return [leaf, accent, leaf, gold][i%4];
  });
  // Leave the three radial entrances open, including the ones not yet built.
  const trees = ground.trees(single), edge = (ground.shore ?? 67) - 4;
  grove(group, Array.from({ length: trees }, (_, i) => {
    const a = (i%2 ? 1 : -1) * (.34 + Math.floor(i/2)*.42);
    const radius = Math.min(i === 9 || i === 11 ? 63 : 54, edge);
    return { x: radius*Math.sin(a), z: radius*Math.cos(a), size: .85 + i*37 % 10 / 25, conifer: ground.conifers?.(i) };
  }), ground.crowns);
  courtDetail(group, ground, edge);
  return group;
}

const flat = () => new T.MeshLambertMaterial({ flatShading: true });
const tone = (palette, i, k) => new T.Color(palette[i % palette.length]).offsetHSL((k-1)*.012, 0, (k-1)*.05);

// Faceted broadleaf puffs and tiered conifers; every tree is three or four instances.
export function grove(parent, spots, crowns) {
  if (!spots.length) return;
  const broad = spots.filter(spot => !spot.conifer), pines = spots.filter(spot => spot.conifer);
  repeat(parent, new T.CylinderGeometry(.5, .9, 1, 6), spots.length, (trunk, i) => {
    const { x, z, size } = spots[i];
    trunk.position.set(x, 3.2*size, z);
    trunk.scale.set(size, 6.4*size, size);
    return '#7b5a43';
  }, flat());
  if (broad.length) repeat(parent, new T.IcosahedronGeometry(1, 0), broad.length*4, (puff, i) => {
    const { x, z, size } = broad[i >> 2], k = i & 3;
    const [dx, dy, dz, r] = [[0, 10.5, 0, 4.4], [-2.6, 8.4, 1.5, 3.3], [2.5, 8.8, -1.3, 3.5], [.6, 12.6, -.4, 2.8]][k];
    puff.position.set(x + dx*size, dy*size, z + dz*size);
    puff.rotation.set(i*.7, i*1.3, i*.4);
    puff.scale.setScalar(r*size);
    return tone(crowns, i >> 2, k % 3);
  }, flat());
  if (pines.length) repeat(parent, new T.ConeGeometry(1, 1, 7), pines.length*3, (tier, i) => {
    const { x, z, size } = pines[Math.floor(i/3)], k = i % 3;
    tier.position.set(x, (7.5 + k*3.4)*size, z);
    tier.scale.set((5.2 - k*1.4)*size, (6.4 - k*.9)*size, (5.2 - k*1.4)*size);
    tier.rotation.y = i*.9;
    return tone(['#2f7a5a', '#3a8d63', '#286b50'], Math.floor(i/3), k);
  }, flat());
}

// Grass tufts on the outer rim and warm lamps at each entrance, clear of every lot.
function courtDetail(group, ground, edge) {
  const gap = a => [60, 180, 300].some(g => Math.abs(((a*180/Math.PI - g) % 360 + 540) % 360 - 180) < 16);
  const tufts = Array.from({ length: 96 }, (_, i) => i*2.39996).filter(a => !gap(a % (2*Math.PI)));
  repeat(group, new T.ConeGeometry(.9, 2.4, 4), tufts.length, (tuft, i) => {
    const a = tufts[i], r = Math.min(57 + (i*29 % 7), edge);
    tuft.position.set(r*Math.sin(a), 1.4, -r*Math.cos(a));
    tuft.rotation.set((i%5 - 2)*.12, i, 0);
    return tone([ground.lawn, ground.bed], i, i % 3);
  }, flat());
  const lamps = [60, 180, 300].flatMap(gap => [-19, 19].map(turn => (gap + turn)*Math.PI/180));
  repeat(group, new T.CylinderGeometry(.35, .5, 9, 6), lamps.length, (post, i) => {
    post.position.set(32*Math.sin(lamps[i]), 5.5, -32*Math.cos(lamps[i]));
    return dark;
  });
  repeat(group, new T.IcosahedronGeometry(1.3, 1), lamps.length, (glow, i) => {
    glow.position.set(32*Math.sin(lamps[i]), 10.6, -32*Math.cos(lamps[i]));
    return '#ffe2a0';
  }, new T.MeshBasicMaterial());
}

const hash = (x, y, z) => {
  const n = Math.sin(x*12.9898 + y*78.233 + z*37.719)*43758.5453;
  return n - Math.floor(n);
};
// A floating rock: earth under the lawn, darkening to a crystal-tipped point.
export function islandRock(parent, x, z, radius, depth, accent) {
  const shape = new T.ConeGeometry(radius, depth, 18, 6);
  shape.rotateX(Math.PI);
  shape.translate(0, -depth/2 - 5.4, 0);
  const position = shape.attributes.position, colors = [];
  const top = new T.Color('#6b5341'), middle = new T.Color('#43344a'), tip = new T.Color('#1d1828');
  for (let i = 0; i < position.count; i++) {
    const px = position.getX(i), py = position.getY(i), pz = position.getZ(i);
    const t = Math.min(1, (-py - 5.4) / depth), noise = hash(Math.round(px), Math.round(py), Math.round(pz));
    if (t > .04) {
      const squeeze = .78 + noise*.34;
      position.setXYZ(i, px*squeeze, py - noise*depth*.08, pz*squeeze);
    }
    const color = t < .5 ? top.clone().lerp(middle, t*2) : middle.clone().lerp(tip, t*2 - 1);
    colors.push(...color.offsetHSL(0, 0, (noise - .5)*.05).toArray());
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const rock = new T.Mesh(shape, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  rock.position.set(x, 0, z);
  parent.add(rock);
  for (const [dx, dz, r] of [[0, 0, 4.2], [3.5, 2, 2.6], [-3, -2.5, 2.2]]) {
    const crystal = solid(rock, new T.OctahedronGeometry(r), accent, dx, -depth - 7.5 - r, dz);
    crystal.material = new T.MeshBasicMaterial({ color: accent, transparent: true, opacity: .85 });
    crystal.scale.y = 1.8;
  }
  return rock;
}

export function townGreen(scene, bounds) {
  cylinder(scene, '#244d50', bounds.x, -6, bounds.z, bounds.radius, 9);
  cylinder(scene, '#34665d', bounds.x, -1, bounds.z, bounds.radius - 4, 1.4);
  const plaza = new T.Group();
  plaza.position.z = 48;
  scene.add(plaza);
  cylinder(plaza, '#d9bd91', 0, 0, 0, 18, 1);
  cylinder(plaza, '#416983', 0, 1, 0, 11, 2);
  cylinder(plaza, '#80e4e2', 0, 2, 0, 9, 1);
  const compass = new T.Group();
  plaza.add(compass);
  for (let i = 0; i < 3; i++) ring(compass, gold, 0, 12, 0, 8).rotation.y = i*Math.PI/3;
  solid(compass, new T.OctahedronGeometry(4), '#adfff4', 0, 12, 0);
  // Public footpaths reach the green, not private collaboration courtyards.
  for (const side of [-1, 1]) {
    const path = new T.CatmullRomCurve3([
      new T.Vector3(0, 0, 48), new T.Vector3(side*45, 0, 59),
      new T.Vector3(side*70, 0, 56), new T.Vector3(side*128, 0, 45)
    ]);
    const walk = solid(scene, new T.TubeGeometry(path, 30, 4, 8), '#bfaa85', 0, 0, 0);
    walk.scale.y = .22;
    for (const t of [.3, .5, .7, .9]) {
      const p = path.getPoint(t);
      cylinder(scene, dark, p.x, 3, p.z-5, .4, 7);
      solid(scene, new T.IcosahedronGeometry(1.4), '#fff2aa', p.x, 7, p.z-5);
    }
  }
  box(scene, '#bfaa85', 0, .36, 34, 8, .7, 88);
  for (const x of [-143, 143]) {
    const pond = cylinder(scene, '#2e8695', x, -.18, 142, 28, .5);
    pond.scale.z = .6;
    for (let i = 0; i < 5; i++) {
      const a = i*1.3;
      cylinder(scene, '#8ac588', x+17*Math.cos(a), .25, 142+9*Math.sin(a), 2.5, .4);
    }
  }
  repeat(scene, new T.ConeGeometry(1, 1, 6), 72, (tree, i) => {
    const a = i*Math.PI/36, r = bounds.radius - 29 + 10*Math.sin(i*7);
    tree.position.set(bounds.x + r*Math.cos(a), 6, bounds.z + r*Math.sin(a));
    tree.scale.set(4+i%3, 12+i%7, 4+i%3);
    return i%3 ? '#266255' : '#469878';
  });
  const flock = new T.Group();
  plaza.add(flock);
  const wings = [], wingShape = new T.BufferGeometry();
  wingShape.setAttribute('position', new T.Float32BufferAttribute([0, 0, -1, 3.2, .5, 1.6, 0, 0, .6], 3));
  const feather = new T.MeshBasicMaterial({ color: '#fff3d6', side: T.DoubleSide });
  for (let i = -2; i <= 2; i++) {
    for (const side of [-1, 1]) {
      const wing = new T.Mesh(wingShape, feather);
      wing.position.set(i*6, 0, Math.abs(i)*6);
      wing.scale.x = side;
      flock.add(wing);
      wings.push({ wing, i, side });
    }
  }
  function spin(time) {
    compass.rotation.y = time*.35;
    const a = time*.18;
    flock.position.set(121*Math.sin(a), 43+4*Math.cos(a*2), 81*Math.cos(a));
    flock.rotation.y = a-Math.PI/2;
    for (const { wing, i, side } of wings) wing.rotation.z = side*(.24+.48*Math.sin(time*5+i));
  }
  spin(0);
  return { plaza, spin };
}

export function streetLife(scene, x, z, color) {
  const group = new T.Group();
  group.position.set(x, 0, z);
  scene.add(group);
  const car = new T.Group();
  group.add(car);
  box(car, color, 0, 2.5, 0, 6, 2, 3);
  box(car, dark, 0, 4, 0, 3.5, 1.5, 2.8);
  for (const side of [-1, 1]) {
    box(car, '#fff2ab', 3, 2.5, side, .3, .8, .8);
    for (const wheel of [-2, 2]) cylinder(car, '#162330', wheel, 1.9, side*1.5, .8, .55).rotation.x = Math.PI/2;
  }
  const people = [gold, '#ffa186', '#c8a9ff'].map(shirt => {
    const person = new T.Group();
    group.add(person);
    cylinder(person, shirt, 0, 2.8, 0, .85, 2.7);
    solid(person, new T.IcosahedronGeometry(.94), '#ffc99a', 0, 4.7, 0);
    for (const side of [-1, 1]) box(person, dark, side*.35, 1.3, 0, .45, 1, .5);
    return person;
  });
  return (time, near) => {
    group.visible = near;
    if (!near) return;
    const a = time*.29+x;
    car.position.set(23*Math.sin(a), 0, 23*Math.cos(a));
    car.rotation.y = a;
    people.forEach((person, i) => {
      const t = (i%2 ? -1 : 1)*time*.09 + i*2 + z;
      person.position.set(28*Math.cos(t), .18*Math.sin(time*6+i), 28*Math.sin(t));
    });
  };
}
