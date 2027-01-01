import { branchPath, canopyURL, cityBounds, cityPlan, constructionLabel, MAX_PROJECTS, practiceSlot } from './streets.js';
import { campusStructure } from './project-campus.js';
import { defaultNeighborhood, motifs } from './block-design.js';
import { blockStudio, copyBrief } from './block-studio.js';
import { neighborhoodStudio } from './neighborhood-studio.js';

const $ = selector => document.querySelector(selector);
const canvas = $('canvas'), book = $('dialog'), status = $('footer output');
const hint = 'Drag to pan · Select a street to visit or a building to read';
const places = new Map(), labels = [];
let selected, reading, notice, directoryLinks;
$('header a').href = canopyURL();
const gateway = url => url.replace(/^https:\/\/ipfs\.io\/ipfs\//, 'https://gateway.pinata.cloud/ipfs/');

function artwork(parent, url, title) {
  if (!url) return;
  const image = new Image();
  image.alt = title;
  image.onerror = () => {
    if (!parent.contains(image)) return;
    image.remove();
    parent.title = `${title} unavailable`;
    if (parent.id === 'gallery') $('dialog output').textContent = parent.title;
    if (parent.id === 'edition') $('dialog output').textContent = 'Supporter artwork unavailable. Mint receipt retained.';
  };
  image.src = gateway(url);
  parent.append(image);
}

function selectPlace(place) {
  selected?.node.classList.remove('selected');
  selected = place;
  place.node.classList.add('selected');
  const url = new URL(location.href);
  url.searchParams.set('entity', place.id);
  history.replaceState(null, '', url);
  $('header a').href = canopyURL(place.practice || place.street?.practice ? null : place.id, directoryLinks);
}

function openBook(place) {
  selectPlace(place);
  $('#details').hidden = !!place.street.practice;
  $('#details').href = $('header a').href;
  $('#street').textContent = `${place.street.name} Street`;
  $('#title').textContent = place.name;
  $('#gallery').replaceChildren();
  artwork($('#gallery'), place.image, `${place.name} artwork`);
  artwork($('#gallery'), place.banner || place.street.header, place.banner ? 'Project banner' : 'Creator banner');
  $('dialog small').textContent = place.stage;
  $('#website').hidden = !place.website;
  if (place.website) $('#website').href = place.website;
  else $('#website').removeAttribute('href');
  $('#milestones').replaceChildren();
  for (const item of place.milestones) {
    const row = document.createElement('li');
    row.textContent = `${item.name} · ${item.stage}`;
    $('#milestones').append(row);
  }
  const edition = $('#edition');
  edition.hidden = !place.edition;
  edition.replaceChildren();
  edition.removeAttribute('href');
  if (place.edition) {
    artwork(edition, place.edition.image, 'Supporter artwork');
    edition.append(`Base Supporter #${place.edition.token} · ${place.edition.image ? '' : 'Artwork unavailable · '}Mint receipt ↗`);
    edition.href = place.edition.receipt;
  }
  const { editor, file, github, error, starter } = place.block;
  $('#edit').hidden = !editor;
  if (editor) $('#edit').href = editor;
  else $('#edit').removeAttribute('href');
  $('#brief').hidden = !editor;
  $('#github').hidden = !github;
  if (github) $('#github').href = github;
  else $('#github').removeAttribute('href');
  $('dialog code').textContent = editor ? file : 'Local preview only · No repository file';
  $('#design-error').textContent = error ? `Default garden shown: ${error}`
    : starter ? 'Starter design · Try a design to make it yours' : '';
  $('#manual-brief').hidden = true;
  $('#preview').hidden = !place.preview;
  $('#preview').onclick = place.preview;
  $('dialog p').textContent = place.description || 'No project description published.';
  $('dialog output').textContent = '';
  book.showModal();
  book.scrollTop = 0;
}

function showEdition(place) {
  openBook(place);
  $('#edition').focus();
}

$('#brief').onclick = () => copyBrief(selected, book);

const listen = $('#listen');
function stop() {
  if (reading) {
    reading = null;
    speechSynthesis.cancel();
  }
  listen.textContent = '▶ Listen';
}
book.onclose = stop;
listen.onclick = () => {
  if (reading) return stop();
  const voice = window.speechSynthesis?.getVoices().find(v => v.localService && v.lang.startsWith('en'));
  if (!voice) {
    $('dialog output').textContent = 'No local English voice available on this device.';
    return;
  }
  $('dialog output').textContent = '';
  const speech = new SpeechSynthesisUtterance(`${selected.name}. ${$('dialog p').textContent}`);
  speech.voice = voice;
  speech.onend = speech.onerror = event => {
    if (reading !== speech) return;
    if (event.error) $('dialog output').textContent = `Playback failed: ${event.error}`;
    reading = null;
    listen.textContent = '▶ Listen';
  };
  reading = speech;
  listen.textContent = '■ Stop';
  speechSynthesis.speak(speech);
};
window.speechSynthesis?.getVoices();

// Never add rehearsal lots to the verified projection or send them to Canopy.
function practiceStreet() {
  const value = new URLSearchParams(location.search).get('growth');
  if (value === null) return null;
  const count = Number(value);
  if (!Number.isInteger(count) || count < 1 || count > MAX_PROJECTS) {
    throw new Error(`Choose a practice street with 1–${MAX_PROJECTS} projects.`);
  }
  $('#practice').hidden = true;
  $('#growth').hidden = false;
  for (const link of $('#growth').querySelectorAll('a')) {
    if (link.textContent === value) link.setAttribute('aria-current', 'page');
  }
  return {
    id: 'practice', name: 'Practice', practice: true,
    projects: Array.from({ length: count }, (_, index) => ({
      id: `practice:${index + 1}`, name: `Lot ${index + 1}`, repository: '',
      description: 'A fictional building for trying out street growth. Nothing here is signed, published or enrolled.'
    }))
  };
}

function starterBlock(slot, accent) {
  const design = { motif: motifs[slot % (motifs.length - 1)], accent, parts: [] };
  return { file: `landmark-${slot+1}.json`, design, source: JSON.stringify(design, null, 2) };
}

function prepare({ streets, blocks, neighborhoods = {}, capacity }) {
  const practice = practiceStreet();
  const pins = practice ? [...streets, { id: practice.id, slot: practiceSlot(streets), projects: [] }] : streets;
  const plan = cityPlan(practice ? [...streets, practice] : streets, capacity, pins);
  for (const street of plan) {
    street.hood = neighborhoods[street.id];
    street.look = street.hood?.design ?? defaultNeighborhood(street.tint);
    $('#places').append(new Option(street.name, street.name));
    for (const court of street.courts) for (const lot of court.lots) {
      const project = { ...lot, color: lot.color || street.tint };
      const site = { project, items: [], index: street.slot, phase: 'Design study' };
      const model = campusStructure(site, { repositories: lot.evidence ? [lot.evidence] : [] });
      const block = blocks[lot.id] ?? starterBlock(lot.slot, street.tint);
      places.set(lot.id, { ...lot, street, site, model, block,
        x: street.x+lot.x, z: street.z+lot.z, courtX: street.x+court.x, courtZ: street.z+court.z,
        stage: street.practice ? 'Practice lot · Not a Canopy publication' : constructionLabel(model),
        milestones: [...model.levels, ...model.grounds],
        design: block.design || { motif: 'garden', accent: project.color, parts: [] }
      });
      $('#places').append(new Option(lot.name, lot.name));
    }
  }
  return plan;
}

function navigation(plan, visitProject, exitStudio) {
  $('header form').onsubmit = event => {
    event.preventDefault();
    const query = $('header input').value.trim().toLowerCase();
    const matches = p => p.name.toLowerCase().includes(query);
    const street = plan.find(s => `${s.name} street`.toLowerCase() === query) || plan.find(matches);
    const all = [...places.values()];
    const place = all.find(p => p.name.toLowerCase() === query) || all.find(matches);
    if (!query || (!street && !place)) { status.textContent = 'No matching street or project.'; return; }
    exitStudio?.();
    if (street && (!place || street.name.toLowerCase() === query)) street.visit();
    else visitProject(place);
  };
  const entity = new URLSearchParams(location.search).get('entity');
  if (!entity || book.open) return;
  const place = places.get(entity);
  const street = plan.find(s => s.id === entity);
  if (place) visitProject(place);
  else if (street) street.visit();
  else status.textContent = 'Street or project not in this study.';
}

function directory(plan, message) {
  canvas.hidden = $('#labels').hidden = $('nav').hidden = true;
  const root = $('#directory');
  root.hidden = false;
  status.textContent = 'Street directory · 3D preview unavailable';
  const notice = document.createElement('p');
  notice.textContent = message;
  root.append(notice);
  function entry(parent, name, image, action) {
    const button = document.createElement('button');
    button.setAttribute('aria-label', name);
    artwork(button, image, `${name} artwork`);
    button.append(name);
    button.onclick = action;
    parent.append(button);
    return button;
  }
  for (const street of plan) {
    const section = document.createElement('section');
    root.append(section);
    street.visit = () => { selectPlace(street); section.scrollIntoView(); };
    street.node = entry(section, `${street.name} Street`, street.avatar, street.visit);
    for (const project of street.projects) {
      const place = places.get(project.id);
      place.preview = null;
      place.node = entry(section, place.name, place.image, () => openBook(place));
    }
  }
  $('#preview').hidden = true;
  navigation(plan, openBook);
}

// Adapt Canopy's reserveLabel: prioritize street names from above, doorsteps up close.
function positionLabels(camera, center, w, h, close) {
  const nav = $('nav');
  const taken = [{ left: nav.offsetLeft, top: 0, right: w, bottom: nav.offsetHeight }];
  $('#labels').classList.toggle('overview', !close);
  const near = [], rest = [];
  for (const label of labels) {
    const { pin, point } = label;
    const distant = close && Math.hypot(point.x-center.x, point.z-center.z) > 82;
    pin.classList.toggle('distant', distant);
    if (close && !distant && pin.firstChild.classList.contains('project')) near.push(label);
    else rest.push(label);
  }
  for (const { pin, point } of [...near, ...rest]) {
    const p = point.clone().project(camera);
    if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1) {
      pin.style.visibility = 'hidden';
      continue;
    }
    const width = pin.offsetWidth, height = pin.offsetHeight;
    const titleHeight = pin.firstChild.offsetHeight;
    const x = (p.x+1)*w/2-width/2, y = (1-p.y)*h/2-titleHeight/2;
    const offsets = [[0, 0], [0, 1], [0, -1]];
    if (width < 50) offsets.push([1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]);
    offsets.push([0, 2], [0, -2]);
    let visible = false;
    for (const [dx, dy] of offsets) {
      const left = Math.max(4, Math.min(w-width-4, x+dx*(width+5))), right = left + width;
      const top = y+dy*(titleHeight+5), bottom = top + height;
      if (top < 3 || bottom > h-3 || right > w) continue;
      if (taken.some(b => left < b.right+3 && right > b.left-3 && top < b.bottom+3 && bottom > b.top-3)) continue;
      taken.push({ left, top, right, bottom });
      pin.style.transform = `translate(${left}px,${top}px)`;
      visible = true;
      break;
    }
    pin.style.visibility = visible ? 'visible' : 'hidden';
  }
}

function draw(T, buildCampus, art, plan, context) {
  const bounds = cityBounds(plan);
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 3000);
  const sun = new T.DirectionalLight('#ffefce', 2.2);
  sun.position.set(-100, 200, 90);
  scene.add(sun, new T.HemisphereLight('#deefff', '#b39acd', 1.8));
  const grid = new T.GridHelper(1800, 90, '#336075', '#264659');
  grid.position.y = -6;
  scene.add(grid);
  const targets = [], center = new T.Vector3(bounds.x, 0, bounds.z), actors = [], campuses = [];
  const { plaza, spin } = art.townGreen(scene, bounds);
  const studio = $('#studio'), hood = $('#hood');
  const elevations = [570, 250, 1200];
  let scale = 1, rotation = 0, unit, tilt, editing, hooding, clock = 0, last = 0, frame, framing;
  const viewAngle = () => tilt ?? (framing === 'growth' && canvas.clientWidth <= 650 ? 2 : 0);
  const courtUnit = (w, h) => Math.max((w < 600 ? 132 : 155)/w, 125/h);
  const overview = () => Math.max(2*bounds.radius / canvas.clientWidth, 1.4*bounds.radius / canvas.clientHeight);
  function render() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const panel = editing ? studio : hooding ? hood : null;
    const side = panel && w > 720 ? panel.offsetWidth + 12 : 0;
    const bottom = panel && !side ? panel.offsetHeight + 12 : 0;
    if (panel) {
      const width = w-side, height = h-bottom;
      unit = (framing === 'street' ? courtUnit(width, height) : Math.max(64/width, 52/height)) * 5/scale;
    } else {
      if (framing === 'street') scale = overview() / courtUnit(w, h);
      if (framing === 'growth') scale = overview() / Math.max(580/w, 300/h);
      unit = overview()/scale;
    }
    camera.left = -(w+side) * unit / 2;
    camera.right = (w-side) * unit / 2;
    camera.top = (h-bottom) * unit / 2;
    camera.bottom = -(h+bottom) * unit / 2;
    camera.position.set(600 * Math.sin(rotation), elevations[viewAngle()], 600 * Math.cos(rotation)).add(center);
    camera.lookAt(center);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    for (const place of campuses) {
      const p = place.group.position.clone().project(camera);
      const inFrame = Math.abs(p.x) < 1 + 100/(w*unit) && Math.abs(p.y) < 1 + 120/(h*unit);
      place.group.visible = inFrame && (unit < 1.65 || !!editing);
      place.outline.visible = inFrame && !place.group.visible;
    }
    const close = scale > 1 && framing !== 'growth' && unit <= Math.max(.32, courtUnit(w, h)*1.05);
    for (const actor of actors) {
      const p = actor.point.clone().project(camera);
      actor.near = close && Math.abs(p.x) < 1.25 && Math.abs(p.y) < 1.25;
      actor.move(clock, actor.near);
    }
    renderer.render(scene, camera);
    $('#labels').hidden = !!panel;
    if (!panel) positionLabels(camera, center, w, h, close);
  }
  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (document.hidden || book.open || now-last < 1000/12) return;
    clock += Math.min(.1, (now-last)/1000);
    last = now;
    if (Math.abs(plaza.position.z-center.z) < 500*unit && Math.abs(center.x) < 800*unit) spin(clock);
    for (const actor of actors) if (actor.near) actor.move(clock, true);
    for (const place of campuses) if (place.group.visible && (unit < .46 || editing === place)) {
      place.art.userData.animate(clock);
      place.crane?.(clock);
      place.display?.(clock);
    }
    renderer.render(scene, camera);
  }
  function motion(enabled) {
    cancelAnimationFrame(frame);
    $('#motion').setAttribute('aria-pressed', String(enabled));
    $('#motion').textContent = enabled ? 'Ⅱ' : '▶';
    if (enabled) frame = requestAnimationFrame(animate);
  }
  $('#motion').onclick = () => motion($('#motion').getAttribute('aria-pressed') !== 'true');
  function visit(x, z, mode) {
    center.set(x, 0, z);
    framing = mode;
    scale = 1;
    status.textContent = hint;
    render();
  }
  function sign(name, image, x, y, z, action, kind, number) {
    const pin = document.createElement('div'), node = document.createElement('button');
    node.className = kind;
    node.setAttribute('aria-label', name);
    node.title = name;
    artwork(node, image, `${name} artwork`);
    if (kind === 'project' && (image || number)) {
      const badge = document.createElement('span');
      badge.textContent = number || Array.from(name).slice(0, 2).join('').toUpperCase();
      if (number) node.classList.add('sample');
      node.append(badge);
    }
    const text = document.createElement('b');
    text.textContent = name;
    node.append(text);
    node.onclick = action;
    pin.append(node);
    $('#labels').append(pin);
    const label = { pin, point: new T.Vector3(x, y, z) };
    if (kind === 'sign') labels.unshift(label);
    else labels.push(label);
    return node;
  }
  function doorstep(place) {
    const node = document.createElement('div');
    node.className = 'doorstep';
    function action(icon, title, callback) {
      const button = document.createElement('button');
      button.textContent = icon;
      button.title = `${title} · ${place.name}`;
      button.setAttribute('aria-label', button.title);
      button.onclick = callback;
      node.append(button);
    }
    action('♫', 'Listen', place.listen);
    action('✎', 'Try a design', place.preview);
    if (place.website) {
      const link = document.createElement('a');
      link.href = place.website;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.title = `Visit ${place.name}`;
      link.setAttribute('aria-label', link.title);
      link.textContent = '↗';
      node.append(link);
    }
    if (place.edition) action(`◇ ${place.edition.token}`, 'Supporter edition', place.showEdition);
    place.node.parentElement.append(node);
  }
  function streetDoorstep(street) {
    const node = document.createElement('div'), button = document.createElement('button');
    node.className = 'doorstep';
    button.textContent = '✎';
    button.title = `Design neighborhood · ${street.name} Street`;
    button.setAttribute('aria-label', button.title);
    button.onclick = () => designStreet(street);
    node.append(button);
    street.node.parentElement.append(node);
  }
  function mesh(parent, shape, color, x, y, z) {
    const item = new T.Mesh(shape, new T.MeshLambertMaterial({ color }));
    item.position.set(x, y, z);
    parent.add(item);
    return item;
  }
  function billboard(url, x, z, title, place) {
    const frame = mesh(scene, new T.BoxGeometry(33, 15, 1), '#172f48', x, 16, z);
    frame.userData.place = place;
    targets.push(frame);
    frame.rotation.y = .65;
    for (const side of [-12, 12]) mesh(frame, new T.BoxGeometry(1, 10, 1), '#abcbd2', side, -11, 0);
    function hang(texture) {
      texture.colorSpace = T.SRGBColorSpace;
      const ratio = texture.image.width / texture.image.height;
      const panel = new T.Mesh(new T.PlaneGeometry(Math.min(32, 14*ratio), Math.min(14, 32/ratio)),
        new T.MeshBasicMaterial({ map: texture }));
      panel.position.z = .6;
      frame.add(panel);
      render();
    }
    new T.TextureLoader().load(gateway(url), hang, undefined, () => {
      const fallback = document.createElement('canvas');
      fallback.width = 512;
      fallback.height = 224;
      const ctx = fallback.getContext('2d');
      ctx.fillStyle = '#83ebcf';
      ctx.font = 'bold 46px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(title, 256, 100, 500);
      ctx.font = '32px system-ui';
      ctx.fillText('Banner unavailable', 256, 162);
      hang(new T.CanvasTexture(fallback));
      place.street.node.title = `${title} Street · Banner unavailable`;
    });
  }
  const editor = blockStudio(studio, design => {
    editing.art = art.replaceArt(editing.group, editing.art, design);
    render();
  });
  function viewDraft(context) {
    framing = context ? 'street' : 'detail';
    $('#context').setAttribute('aria-pressed', String(context));
    rotation = context ? 0 : -editing.angle + .32;
    tilt = context ? 0 : 1;
    if (context) center.set(editing.courtX, 0, editing.courtZ);
    else center.set(editing.x, 10, editing.z);
    scale = 5;
    render();
  }
  $('#context').onclick = () => viewDraft(framing !== 'street');
  function preview(place) {
    exitHood();
    book.close();
    selectPlace(place);
    editing = place;
    editor.open(place);
    viewDraft(false);
  }
  function exitStudio() {
    const place = editing;
    if (!place) return;
    place.art = art.replaceArt(place.group, place.art, place.design);
    editing = null;
    editor.close();
    tilt = 0;
    rotation = 0;
    visit(place.courtX, place.courtZ, 'street');
    place.node.focus({ preventScroll: true });
  }
  $('#exit-studio').onclick = exitStudio;
  function landscape(street, look) {
    const single = street.projects.length === 1;
    street.greens = street.greens.map((green, i) => {
      art.discard(scene, green);
      const court = street.courts[i];
      return art.courtGreen(scene, street.x+court.x, street.z+court.z, look, single);
    });
    render();
  }
  const neighborhood = neighborhoodStudio(hood, landscape);
  function frameHood(street) {
    framing = 'street';
    rotation = tilt = 0;
    center.set(street.x, 0, street.z);
    scale = 5;
  }
  function designStreet(street) {
    exitStudio();
    book.close();
    selectPlace(street);
    hooding = street;
    frameHood(street);
    neighborhood.open(street);
  }
  function exitHood() {
    const street = hooding;
    if (!street) return;
    hooding = null;
    neighborhood.close();
    landscape(street, street.look);
    street.visit();
    street.node.focus({ preventScroll: true });
  }
  $('#exit-hood').onclick = exitHood;
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    exitStudio();
    exitHood();
  });
  for (const street of plan) {
    const { x: sx, z: sz, tint } = street;
    street.visit = () => { selectPlace(street); visit(sx, sz, 'street'); };
    street.node = sign(`${street.name} Street`, street.avatar, sx, 5, sz+68, street.visit, 'sign');
    if (!street.practice) streetDoorstep(street);
    street.greens = [];
    for (const court of street.courts) {
      street.greens.push(art.courtGreen(scene, sx+court.x, sz+court.z, street.look, street.projects.length === 1));
      actors.push({ point: new T.Vector3(sx+court.x, 0, sz+court.z), move: art.streetLife(scene, sx+court.x, sz+court.z, tint) });
      if (court.parent >= 0) art.boulevard(scene, branchPath(street.courts[court.parent], court), sx, sz);
      for (const lot of court.lots) {
        const place = places.get(lot.id);
        const { x, z, site, model, design } = place;
        const group = new T.Group();
        buildCampus(group, site, model, { promenade: false });
        group.rotation.y = -lot.angle;
        group.position.set(x, .5, z);
        group.scale.setScalar(Math.min(.57, 49 / Math.max(1, model.height), 45 / (model.width+38)));
        scene.add(group);
        const outline = mesh(scene, new T.BoxGeometry(15, 14, 15), site.project.color, x, 7, z);
        place.group = group;
        place.outline = outline;
        place.art = art.replaceArt(group, null, design);
        place.crane = model.buildCranes ? art.crane(group, model) : null;
        place.preview = () => preview(place);
        place.listen = () => { openBook(place); listen.click(); };
        if (place.edition) place.showEdition = () => showEdition(place);
        place.display = art.streetFront(group, model.width, site.project.color, place, render,
          message => { status.textContent = message; });
        place.node = sign(lot.name, lot.image, x, 2, z+22, () => openBook(place), 'project',
          street.practice ? lot.slot+1 : null);
        if (street.projects.length > 1 && lot.image) place.node.classList.add('compact');
        doorstep(place);
        group.userData.place = place;
        outline.userData.place = place;
        targets.push(group, outline);
        campuses.push(place);
      }
    }
    if (street.header && street.projects.length) billboard(street.header, sx-46, sz-23, street.name, places.get(street.projects[0].id));
  }
  motion(!matchMedia('(prefers-reduced-motion: reduce)').matches);
  const telescope = sign('Return to Canopy', null, 0, 6, 48, () => $('header a').click(), 'telescope');
  telescope.textContent = '✧';
  telescope.title = 'Return to Canopy';
  function groundDelta(dx, dy) {
    return new T.Vector3(dx, 0, dy / Math.sin(Math.atan2(elevations[viewAngle()], 600))).applyAxisAngle(camera.up, rotation);
  }
  function zoom(factor, focus) {
    if (editing || hooding) {
      scale = Math.max(2, Math.min(10, scale*factor));
      render();
      return;
    }
    if (factor < 1 && scale < 1 && scale * factor <= .7) {
      location.assign($('header a').href);
      return;
    }
    tilt = viewAngle();
    framing = null;
    scale = Math.max(.7, Math.min(Math.max(8, overview()/.08), scale * factor));
    if (focus) center.addScaledVector(focus, unit - overview()/scale);
    status.textContent = scale < 1 ? 'Zoom out further to return to Canopy' : hint;
    render();
  }
  $('#plus').onclick = () => zoom(1.4);
  $('#minus').onclick = () => zoom(1/1.4);
  $('#fit').onclick = () => {
    if (editing) return viewDraft(framing === 'street');
    if (hooding) {
      frameHood(hooding);
      return render();
    }
    rotation = 0;
    tilt = 0;
    visit(bounds.x, bounds.z);
  };
  $('#rotate').onclick = () => { rotation += Math.PI/6; render(); };
  $('#tilt').onclick = () => { tilt = (viewAngle()+1)%elevations.length; render(); };
  canvas.onkeydown = event => {
    const movements = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    const move = movements[event.key];
    if (move) center.addScaledVector(new T.Vector3(move[0], 0, move[1]).applyAxisAngle(camera.up, rotation), 28*unit);
    else if (event.key === 'q' || event.key === 'e') rotation += event.key === 'q' ? -.12 : .12;
    else if (event.key === '+' || event.key === '-') return zoom(event.key === '+' ? 1.2 : 1/1.2);
    else return;
    event.preventDefault();
    render();
  };
  canvas.onwheel = event => {
    event.preventDefault();
    zoom(Math.exp(-event.deltaY * .002), groundDelta(event.offsetX-canvas.clientWidth/2, event.offsetY-canvas.clientHeight/2));
  };
  const pointers = new Map();
  let drag, pinch;
  canvas.onpointerdown = event => {
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, event);
    if (pointers.size > 1) {
      drag = null;
      const [a, b] = pointers.values();
      pinch = Math.hypot(a.clientX-b.clientX, a.clientY-b.clientY);
      return;
    }
    drag = { x: event.clientX, y: event.clientY, start: center.clone() };
  };
  canvas.onpointermove = event => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, event);
    if (pointers.size === 2) {
      const [a, b] = pointers.values();
      const distance = Math.hypot(a.clientX-b.clientX, a.clientY-b.clientY);
      const rect = canvas.getBoundingClientRect();
      if (distance && pinch) zoom(distance / pinch, groundDelta(
        (a.clientX+b.clientX-rect.width)/2-rect.left, (a.clientY+b.clientY-rect.height)/2-rect.top));
      pinch = distance;
      return;
    }
    if (!drag) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    center.copy(drag.start).addScaledVector(groundDelta(dx, dy), -unit);
    render();
  };
  canvas.onpointercancel = event => { pointers.delete(event.pointerId); drag = null; pinch = null; };
  canvas.onpointerup = event => {
    pointers.delete(event.pointerId);
    pinch = null;
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    if (moved || editing || hooding) return;
    const ray = new T.Raycaster();
    ray.setFromCamera({ x: 2*event.offsetX/canvas.clientWidth-1, y: 1-2*event.offsetY/canvas.clientHeight }, camera);
    let hit = ray.intersectObjects(targets.filter(target => target.visible))[0]?.object;
    while (hit && !hit.userData.place && !hit.userData.action) hit = hit.parent;
    if (hit?.userData.action) hit.userData.action();
    else if (hit) openBook(hit.userData.place);
  };
  new ResizeObserver(() => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    render();
  }).observe(canvas);
  const panels = new ResizeObserver(() => { if (editing || hooding) render(); });
  panels.observe(studio);
  panels.observe(hood);
  canvas.addEventListener('webglcontextlost', () => {
    motion(false);
    editor.close();
    neighborhood.close();
    editing = hooding = null;
    directory(plan, 'The graphics connection was lost. Refresh to try the 3D view again.');
  }, { once: true });
  const practice = plan.find(entry => entry.practice);
  if (practice) visit(practice.x, practice.z-110, 'growth');
  const invalid = [...campuses.map(place => place.block), ...plan.map(street => street.hood)].filter(design => design?.error);
  status.textContent = [notice, invalid.length ? `Invalid designs: ${invalid.map(design => design.file).join(', ')}. Using defaults.` : '']
    .filter(Boolean).join(' · ') || hint;
  navigation(plan, place => {
    visit(place.courtX, place.courtZ, 'street');
    openBook(place);
  }, () => {
    exitStudio();
    exitHood();
  });
}

async function start() {
  const response = await fetch('/pilot');
  if (!response.ok) throw new Error(`Pilot unavailable (${response.status})`);
  const pilot = await response.json();
  directoryLinks = pilot.directory;
  notice = pilot.notice;
  const plan = prepare(pilot);
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!context) return directory(plan, 'WebGL 2 is unavailable. You can still read the projects and open their design files.');
  let modules;
  try {
    modules = await Promise.all([import('three'), import('./campus-buildings.js'), import('./city-art.js')]);
  } catch (error) {
    return directory(plan, `Could not load the 3D renderer: ${error.message}`);
  }
  const [three, buildings, art] = modules;
  draw(three, buildings.buildCampus, art, plan, context);
}

start().catch(error => {
  status.textContent = `Cannot load private street study: ${error.message}`;
});
