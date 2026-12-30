// Decent City toggle for the Planning Office. Off by default, so the first edition is unchanged.
import { copyBrief } from './block-studio.js';
import { canopyURL } from './streets.js';

const $ = selector => document.querySelector(selector);
const EDIT_BASE = 'https://github.com/A-Decent-Agency/a-decent-agency.github.io/edit/main/';
const gateway = url => url?.replace(/^https:\/\/ipfs\.io\/ipfs\//, 'https://gateway.pinata.cloud/ipfs/') || '';

export function mountCityLayer({ flight, notify }) {
  const button = $('#city-layer'), camera = $('#flight-camera'), dialog = $('#city-place-dialog');
  let layer = null, building = null, open = null, active = null, panel = false;
  // The site panel belongs to the highway; the City speaks through its buildings instead.
  function sitePanel(on) {
    const hidden = $('#workspace').classList.contains('panel-hidden');
    if (!on && !hidden) { panel = true; $('#flight-panel-toggle').click(); }
    if (on && panel && hidden) $('#flight-panel-toggle').click();
    if (on) panel = false;
  }

  async function build(scene) {
    const [{ creatorCity }, snapshot] = await Promise.all([
      import('./canopy-neighborhoods.js'),
      fetch(new URL('../data/canopy-city.json', import.meta.url), { cache: 'no-cache' }).then(response => {
        if (!response.ok) throw new Error(`City snapshot HTTP ${response.status}`);
        return response.json();
      })
    ]);
    const problems = [];
    const city = await creatorCity(snapshot, {
      routeEnd: scene.sites.length ? scene.sites.length - 1 : Infinity,
      onError: message => { problems.push(message); console.warn('[Decent City]', message); }
    });
    scene.addLayer(city);
    if (problems.length) notify(`Decent City: ${problems.length} design ${problems.length === 1 ? 'file' : 'files'} unavailable, showing starter designs.`);
    return city;
  }

  function setCamera(mode) {
    if (camera.value === mode) return;
    camera.value = mode;
    camera.dispatchEvent(new Event('change'));
  }
  function remember(on) {
    const url = new URL(location.href);
    if (on) url.searchParams.set('city', '1'); else url.searchParams.delete('city');
    history.replaceState(history.state, '', url);
  }

  async function show(on) {
    button.disabled = true;
    try {
      const scene = active = await flight();
      if (on && !layer) {
        button.textContent = '⏳ Building city…';
        building ??= build(scene);
        layer = await building;
      }
      if (layer) scene.showLayer(layer, on);
      setCamera(on ? 'free' : 'flight');
      if (on) scene.flyTo(layer.overview);
      setWorld(null);
      chip.hidden = !on;
      sitePanel(!on);
      button.setAttribute('aria-pressed', String(on));
      remember(on);
      if (on) notify(`🏙️ ${layer.streets.length} creator neighborhoods · ${layer.places.length} projects. Click an island to step inside.`);
    } catch (error) {
      building = null;
      console.error('[Decent City]', error);
      notify(`Decent City could not open (${error.message}). The Planning Office is unchanged.`);
    } finally {
      button.disabled = false;
      button.textContent = '🏙️ Decent City';
    }
  }
  button.onclick = () => show(button.getAttribute('aria-pressed') !== 'true');

  const scene = $('#scene'), chip = $('#city-world'), worldName = $('#city-world-name');
  const isOn = () => button.getAttribute('aria-pressed') === 'true';
  let world = null;
  function setWorld(street) {
    world = street;
    const count = street?.projects.length;
    worldName.textContent = street ? `✦ ${street.name} · ${count} ${count === 1 ? 'project' : 'projects'}` : '🏝️ Click an island to step inside';
  }
  function enter(street, focus) {
    setCamera('free');
    setWorld(street);
    active?.flyTo(focus);
  }
  function overview() {
    if (!layer || !isOn()) return;
    setCamera('free');
    setWorld(null);
    active?.flyTo(layer.overview);
  }
  $('#city-world-exit').onclick = overview;
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !isOn() || document.querySelector('dialog[open]')) return;
    if (event.target.closest?.('input, textarea, select, [contenteditable]')) return;
    try { if (document.querySelector(':popover-open')) return; } catch { /* no popover support */ }
    event.preventDefault();
    overview();
  });
  scene.addEventListener('cameramode', event => { if (camera.value !== event.detail) camera.value = event.detail; });
  // Zooming well out of a world counts as leaving it.
  scene.addEventListener('camerazoom', event => { if (world && camera.value === 'free' && event.detail > 2.6) setWorld(null); });
  scene.addEventListener('layerpick', ({ detail }) => {
    const street = detail.street ?? detail.place.street;
    enter(street, detail.place?.focus ?? street.focus);
    if (detail.kind === 'listen') speak(detail.place);
    else if (detail.kind === 'place') visit(detail.place);
  });

  function script(place) {
    return [`${place.name}, on ${place.street.name} Street.`, place.description, place.stage.split(' · ')[0] + '.',
      place.edition ? `Supporter edition number ${place.edition.token} stands beside the building.` : ''].filter(Boolean).join(' ');
  }
  function speak(place) {
    const reader = $('#city-place-listen');
    if (!('speechSynthesis' in window)) { notify('Read aloud is not available in this browser.'); return; }
    if (speechSynthesis.speaking) {
      speechSynthesis.cancel();
      reader.textContent = '🔊 Read aloud';
      return;
    }
    const voice = new SpeechSynthesisUtterance(script(place));
    voice.onend = voice.onerror = () => { reader.textContent = '🔊 Read aloud'; };
    reader.textContent = '⏹ Stop reading';
    speechSynthesis.speak(voice);
  }

  function link(id, href) {
    const anchor = $(id);
    anchor.hidden = !href;
    if (href) anchor.href = href; else anchor.removeAttribute('href');
  }
  function visit(place) {
    open = place;
    const image = $('#city-place-image');
    image.hidden = !place.image;
    image.onerror = () => { image.hidden = true; };
    if (place.image) { image.src = gateway(place.image); image.alt = `${place.name} artwork`; }
    $('#city-place-street').textContent = `${place.street.name.toUpperCase()} STREET · DECENT CITY`;
    $('#city-place-title').textContent = place.name;
    $('#city-place-stage').textContent = `🏗️ ${place.stage}`;
    $('#city-place-description').textContent = place.description || 'This creator has not added a description yet.';
    const edition = $('#city-place-edition');
    edition.replaceChildren();
    link('#city-place-edition', place.edition?.receipt);
    if (place.edition) {
      if (place.edition.image) {
        const art = new Image();
        art.src = place.edition.image;
        art.alt = 'Supporter artwork';
        art.onerror = () => art.remove();
        edition.append(art);
      }
      edition.append(`◇ Base Supporter #${place.edition.token} · receipt ↗`);
    }
    link('#city-place-canopy', canopyURL(place.id));
    link('#city-place-website', place.website);
    link('#city-place-repository', place.repository && `https://github.com/${place.repository}`);
    link('#city-place-edit-block', EDIT_BASE + place.block.file);
    link('#city-place-edit-hood', EDIT_BASE + place.street.neighborhood);
    $('#city-place-listen').textContent = '🔊 Read aloud';
    dialog.querySelector('output').textContent = '';
    dialog.querySelector('textarea').hidden = true;
    if (!dialog.open) dialog.showModal();
  }
  $('#city-place-listen').onclick = () => open && speak(open);
  $('#city-place-brief').onclick = () => open && copyBrief(open, dialog,
    open.block.error ? JSON.stringify(open.block.design) : open.block.source);
  dialog.addEventListener('close', () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); });

  if (new URLSearchParams(location.search).get('city') === '1') show(true);
}
