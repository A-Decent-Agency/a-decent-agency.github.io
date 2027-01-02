// Decent City toggle for the Planning Office. Off by default, so the first edition is unchanged.
import { copyBrief } from './block-studio.js';
import { canopyURL, worldLink, worldSlug } from './streets.js';
import { CREATOR_SALE, mountCreatorCheckout, quantityField, readWorld } from './city-supporters.js';
import { isConnectionsFeed, PEOPLE_KINDS } from './city-connections.js';

const $ = selector => document.querySelector(selector);
const EDIT_BASE = 'https://github.com/A-Decent-Agency/a-decent-agency.github.io/edit/main/';
const gateway = url => url?.replace(/^https:\/\/ipfs\.io\/ipfs\//, 'https://gateway.pinata.cloud/ipfs/') || '';
const short = address => `${address.slice(0, 6)}…${address.slice(-4)}`;
async function readConnections() {
  try {
    const response = await fetch(new URL('../data/city-connections.json', import.meta.url), { cache: 'no-cache' });
    const feed = response.ok ? await response.json() : null;
    return isConnectionsFeed(feed) ? feed : null;
  } catch { return null; }
}

export function mountCityLayer({ flight, notify, session }) {
  const button = $('#city-layer'), camera = $('#flight-camera'), dialog = $('#city-place-dialog');
  let layer = null, building = null, open = null, active = null, panel = false, lines = null, feed = null, directory = null;
  const peopleButton = $('#layer-people'), contractButton = $('#layer-contracts');
  const pressed = control => control.getAttribute('aria-pressed') === 'true';
  // The site panel belongs to the highway; the City speaks through its buildings instead.
  function sitePanel(on) {
    const hidden = $('#workspace').classList.contains('panel-hidden');
    if (!on && !hidden) { panel = true; $('#flight-panel-toggle').click(); }
    if (on && panel && hidden) $('#flight-panel-toggle').click();
    if (on) panel = false;
  }

  async function build(scene) {
    const [{ creatorCity }, linesModule, snapshot, connections, links] = await Promise.all([
      import('./canopy-neighborhoods.js'), import('./city-lines.js'),
      fetch(new URL('../data/canopy-city.json', import.meta.url), { cache: 'no-cache' }).then(response => {
        if (!response.ok) throw new Error(`City snapshot HTTP ${response.status}`);
        return response.json();
      }),
      readConnections(),
      fetch(new URL('../go/index.json', import.meta.url), { cache: 'no-cache', signal: AbortSignal.timeout(4000) })
        .then(response => {
          if (!response.ok) throw Error(`Directory HTTP ${response.status}`);
          return response.json();
        }).catch(error => { console.warn('[Decent City] Using direct Canopy links', error); return null; })
    ]);
    directory = links;
    feed = connections;
    const problems = [];
    const city = await creatorCity(snapshot, {
      routeEnd: scene.sites.length ? scene.sites.length - 1 : Infinity,
      onError: message => { problems.push(message); console.warn('[Decent City]', message); }, live: feed
    });
    scene.addLayer(city);
    // People and contract lines need the feed; without it the City still opens, just unconnected.
    if (feed) {
      const anchors = linesModule.cityAnchors(city, scene, snapshot.host);
      lines = { kinds: linesModule.CONTRACT_KINDS, people: linesModule.peopleLayer(feed, anchors),
        contracts: linesModule.contractLayer(feed, anchors, { icon: new URL('../assets/ens-eth-breathe.png', import.meta.url).href }) };
      scene.addLayer(lines.people);
      scene.addLayer(lines.contracts);
    } else notify('Decent City: live connections are unavailable just now, so people and contract lines are hidden.');
    if (problems.length) notify(`Decent City: ${problems.length} design ${problems.length === 1 ? 'file' : 'files'} unavailable, showing starter designs.`);
    return city;
  }

  function setCamera(mode) {
    if (camera.value === mode) return;
    camera.value = mode;
    camera.dispatchEvent(new Event('change'));
  }
  function remember(on, street) {
    const url = new URL(location.href), slug = on ? worldSlug(street) : '';
    if (on) url.searchParams.set('city', '1'); else url.searchParams.delete('city');
    if (slug) url.searchParams.set('world', slug); else url.searchParams.delete('world');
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
      showLines(on);
      setCamera(on ? 'free' : 'flight');
      if (on) scene.flyTo(layer.overview);
      button.setAttribute('aria-pressed', String(on));
      setWorld(null);
      chip.hidden = !on;
      sitePanel(!on);
      if (on) notify(`🏙️ ${layer.streets.length} creator neighborhoods · ${layer.places.length} projects. Click an island to step inside.`);
      return true;
    } catch (error) {
      building = null;
      console.error('[Decent City]', error);
      notify(`Decent City could not open (${error.message}). The Planning Office is unchanged.`);
      return false;
    } finally {
      button.disabled = false;
      button.textContent = '🏙️ Decent City';
    }
  }
  button.onclick = async () => { if (await show(button.getAttribute('aria-pressed') !== 'true') && isOn()) prefetch(); };

  const scene = $('#scene'), chip = $('#city-world'), worldName = $('#city-world-name'), worldShare = $('#city-world-share');
  const isOn = () => button.getAttribute('aria-pressed') === 'true';
  let world = null;
  function setWorld(street) {
    world = street;
    active?.setOrbit?.(Boolean(street));
    lines?.people.focus(street);
    lines?.contracts.focus(street);
    const count = street?.projects.length;
    worldName.textContent = street ? `✦ ${street.name} · ${count} ${count === 1 ? 'project' : 'projects'}` : '🏝️ Click an island to step inside';
    worldShare.hidden = !worldSlug(street);
    remember(isOn(), street);
    if (street) supporters(street);
  }

  // Each world has its own link, so a creator can send friends straight to their island.
  async function share(street) {
    const slug = worldSlug(street);
    if (!slug) return;
    const url = worldLink(location.href, slug), title = `${street.name}'s world · Decent City`;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title, url }); return; }
      catch (error) { if (error.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(url);
      notify(`🔗 Link copied · ${title}`);
    } catch { notify(`🔗 Share this link: ${url}`); }
  }
  worldShare.onclick = () => world && share(world);

  // Supporter offers are read live from Base, world by world, and raise a stand beside each building.
  const sales = new Map();
  const checkout = mountCreatorCheckout({ dialog: $('#city-supporter-dialog'), session, notify,
    onBought: street => supporters(street, true) });
  // Highway side-panel Supporter cards (js/project-briefs.js) use the same live Base read and checkout.
  $('#campus-details')?.addEventListener('click', async event => {
    const button = event.target.closest('[data-creator-support]');
    if (!button || button.disabled) return;
    const { creatorSupport: key, creatorSeller: seller, creatorSellerName: sellerName, creatorName: name } = button.dataset;
    const street = { id: `decent-creator:${seller}`, name: sellerName, projects: [{ key }] };
    const buttons = [...(button.closest('.support-callout') ?? button).querySelectorAll('[data-creator-support]'), button];
    buttons.forEach(item => { item.disabled = true; });
    try {
      const offer = (await readWorld(street, { fresh: true })).get(key);
      if (offer) checkout.choose({ place: { name, key, street }, offer, street });
      else notify(`◇ No ${name} Supporter edition is on sale right now.`);
    } catch (error) {
      console.warn('[Decent City] Supporter offer unavailable', name, error);
      notify('Base could not be reached just now. Try the Supporter button again in a moment.');
    } finally { buttons.forEach(item => { item.disabled = false; }); }
  });
  function supporters(street, fresh = false) {
    if (!layer || (!fresh && sales.has(street.id))) return sales.get(street.id)?.read;
    const read = readWorld(street, { fresh }).then(offers => {
      sales.set(street.id, { state: 'ready', read });
      for (const place of layer.places) if (place.street === street) {
        place.offer = offers.get(place.key) ?? null;
        place.raiseStand(place.offer);
        if (place.offer) lines?.contracts.offer(place, CREATOR_SALE.listingsAddress);
      }
    }, error => {
      console.warn('[Decent City] Supporter offers unavailable', street.name, error);
      sales.set(street.id, { state: 'error', read });
    }).finally(() => { if (open?.street === street) supportRow(open); });
    sales.set(street.id, { state: 'loading', read });
    if (open?.street === street) supportRow(open);
    return read;
  }
  async function prefetch() {
    for (const street of [world, ...layer.streets].filter(Boolean)) await supporters(street);
  }
  const cardBuy = $('#city-place-buy'), cardQty = $('#city-place-qty');
  const cardField = quantityField(cardQty, cardBuy,
    ({ quantity, total }) => `◇ Support${quantity === '1' ? '' : ` ×${quantity}`} · ${total}`, ({ quantity }) => support(open, quantity));
  function supportRow(place) {
    const sale = sales.get(place.street.id), note = $('#city-place-support-note'), qty = cardQty.closest('label');
    const spot = `${place.street.id}:${place.key}`, same = cardQty.dataset.spot === spot;
    cardBuy.hidden = true; qty.hidden = true; cardBuy.disabled = false;
    if (!sale || sale.state === 'loading') note.textContent = '◇ Checking Supporter editions on Base…';
    else if (sale.state === 'error') {
      cardBuy.hidden = false; cardBuy.dataset.mode = 'retry'; cardBuy.textContent = '↻ Check Supporter edition';
      note.textContent = 'Base could not be reached just now.';
    } else if (place.offer) {
      cardBuy.hidden = false; qty.hidden = false; cardBuy.dataset.mode = 'buy';
      cardField.set(place.offer, same ? cardQty.value : '1');
      cardQty.dataset.spot = spot;
      note.textContent = `Supporter #${place.offer.tokenId} · ${place.offer.price} each · ${place.offer.quantity} left · Base`;
    } else note.textContent = '◇ No Supporter edition on sale yet.';
  }
  function support(place, quantity) {
    if (!place?.offer) return;
    if (quantity) checkout.buy({ place, offer: place.offer, street: place.street, quantity });
    else checkout.choose({ place, offer: place.offer, street: place.street });
  }
  cardBuy.onclick = event => {
    if (!open) return;
    if (event.currentTarget.dataset.mode === 'retry') supporters(open.street, true);
    else { const chosen = cardField.choice(); if (chosen) support(open, chosen.quantity); }
  };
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
    if (detail.kind === 'person') { person(detail.person); return; }
    if (detail.kind === 'contract') { contract(detail.contract, detail.node); return; }
    const street = detail.street ?? detail.place.street;
    enter(street, detail.place?.focus ?? street.focus);
    if (detail.kind === 'listen') speak(detail.place);
    else if (detail.kind === 'place') visit(detail.place);
    else if (detail.kind === 'buy') support(detail.place);
  });

  // Layer toggles in the map legend. Either one opens the City first, so one press always shows the lines.
  function showLines(on) {
    if (!lines || !active) return;
    active.showLayer(lines.people, on && pressed(peopleButton));
    active.showLayer(lines.contracts, on && pressed(contractButton));
  }
  async function toggle(control) {
    const next = !pressed(control);
    control.setAttribute('aria-pressed', String(next));
    if (next && !isOn()) { if (await show(true)) prefetch(); return; }
    showLines(isOn());
    if (next && !lines) notify('Live connections are unavailable just now.');
    else if (next && control === contractButton) notify(`◇ ${lines.contracts.count} Base contracts float above the City. Click a beacon to see who uses it.`);
  }
  peopleButton.onclick = () => toggle(peopleButton);
  contractButton.onclick = () => toggle(contractButton);

  // One card for a person or a contract: what it connects, with links out to the evidence.
  const linkDialog = $('#city-link-dialog');
  function card({ eyebrow, title, image, note, rows, actions = [] }) {
    $('#city-link-eyebrow').textContent = eyebrow;
    $('#city-link-title').textContent = title;
    const art = $('#city-link-image');
    art.hidden = !image;
    if (image) art.src = image; else art.removeAttribute('src');
    $('#city-link-note').textContent = note;
    $('#city-link-rows').replaceChildren(...rows.map(({ icon, color, text, detail, href }) => {
      const item = document.createElement('li'), mark = document.createElement('span'), body = document.createElement(href ? 'a' : 'span');
      mark.textContent = icon; mark.style.color = color; mark.className = 'city-link-mark';
      body.textContent = text;
      if (href) { body.href = href; body.target = '_blank'; body.rel = 'noopener noreferrer'; }
      item.append(mark, body);
      if (detail) { const small = document.createElement('small'); small.textContent = detail; item.append(small); }
      return item;
    }));
    $('#city-link-actions').replaceChildren(...actions);
    if (!linkDialog.open) linkDialog.showModal();
  }
  function action(text, run) {
    const control = document.createElement(typeof run === 'string' ? 'a' : 'button');
    control.textContent = text;
    if (typeof run === 'string') { control.href = run; control.target = '_blank'; control.rel = 'noopener noreferrer'; }
    else { control.type = 'button'; control.onclick = () => { linkDialog.close(); run(); }; }
    return control;
  }
  function person(who) {
    const edges = feed.edges.filter(edge => edge.person.toLowerCase() === who.login.toLowerCase());
    const street = layer.streets.find(item => item.id === who.creator), repos = new Set(edges.map(edge => edge.repository).filter(Boolean));
    card({ eyebrow: street ? `✦ ${street.name.toUpperCase()} · CREATOR` : '🤝 DECENT CITY · CONNECTED BUILDER', title: who.login,
      image: who.avatar ? `${who.avatar}${who.avatar.includes('?') ? '&' : '?'}s=160` : '',
      note: `${repos.size} ${repos.size === 1 ? 'repository' : 'repositories'} · last ${feed.windowDays} days of public GitHub work`,
      rows: edges.map(edge => {
        const kind = PEOPLE_KINDS[edge.kind];
        return { icon: kind.icon, color: kind.color, href: edge.url, text: edge.repository || feed.contracts.find(item => item.address === edge.contract)?.label || short(edge.contract),
          detail: `${kind.label} · ${edge.kind === 'payroll' ? edge.state : `${edge.count}×${edge.last ? ` · ${edge.last.slice(0, 10)}` : ''}`}` };
      }),
      actions: [...(street ? [action('🏝️ Visit their world', () => enter(street, street.focus))] : []), action('⌥ GitHub profile', `https://github.com/${who.login}`)] });
  }
  function contract(item, node) {
    card({ eyebrow: '◇ BASE CONTRACT', title: item.label || item.name, image: new URL('../assets/ens-eth-breathe.png', import.meta.url).href,
      note: `${item.name} · ${short(item.address)}`,
      rows: node.ends.map(end => {
        const kind = lines.kinds[end.kind];
        return { icon: kind.icon, color: kind.color, text: end.what, detail: `${kind.label} · ${end.role}`, href: end.kind === 'offer' ? '' : `https://github.com/${end.what}` };
      }),
      actions: [action('🔎 BaseScan', `https://basescan.org/address/${item.address}`)] });
  }

  function script(place) {
    return [`${place.name}, on ${place.street.name} Street.`, place.description, place.stage.split(' · ')[0] + '.',
      place.offer ? `Supporter edition number ${place.offer.tokenId} waits on the gold stand beside the building, ${place.offer.price} on Base. Press the stand to buy it.`
        : place.edition ? `Supporter edition number ${place.edition.token} stands beside the building.` : ''].filter(Boolean).join(' ');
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
    link('#city-place-canopy', canopyURL(place.id, directory));
    link('#city-place-website', place.website);
    link('#city-place-repository', place.repository && `https://github.com/${place.repository}`);
    link('#city-place-edit-block', EDIT_BASE + place.block.file);
    link('#city-place-edit-hood', EDIT_BASE + place.street.neighborhood);
    supportRow(place);
    work(place);
    $('#city-place-listen').textContent = '🔊 Read aloud';
    dialog.querySelector('output').textContent = '';
    dialog.querySelector('textarea').hidden = true;
    if (!dialog.open) dialog.showModal();
  }
  // Live work on the building's repository and the people connected to it, from the hourly feed.
  function work(place) {
    const box = $('#city-place-work'), summary = place.work;
    box.hidden = !summary;
    if (!summary) return;
    const entry = (icon, item) => {
      const row = document.createElement('li'), link = document.createElement('a');
      link.href = item.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
      link.textContent = `${icon} #${item.number} ${item.title}`;
      row.append(link);
      return row;
    };
    const { open: todo, building, merged } = summary.counts;
    $('#city-place-work-counts').textContent = `📋 ${todo} open · 🔨 ${building} building · ✅ ${merged} merged`;
    $('#city-place-work-list').replaceChildren(...summary.building.slice(0, 2).map(item => entry('🔨', item)),
      ...summary.open.slice(0, 3).map(item => entry('📋', item)), ...summary.merged.slice(0, 2).map(item => entry('✅', item)));
    const crew = new Map();
    for (const edge of feed?.edges || []) if (edge.repository?.toLowerCase() === place.repository?.toLowerCase()) {
      const who = feed.people.find(item => item.login.toLowerCase() === edge.person.toLowerCase());
      if (who) (crew.get(who.login) ?? crew.set(who.login, { who, kinds: [] }).get(who.login)).kinds.push(PEOPLE_KINDS[edge.kind]?.icon);
    }
    $('#city-place-crew').replaceChildren(...[...crew.values()].map(({ who, kinds }) => {
      const chip = document.createElement('button');
      chip.type = 'button'; chip.className = 'city-crew';
      chip.title = `${who.login} · ${kinds.join(' ')}`;
      if (who.avatar) { const face = new Image(); face.src = `${who.avatar}${who.avatar.includes('?') ? '&' : '?'}s=48`; face.alt = ''; chip.append(face); }
      chip.append(`${who.login} ${kinds.join('')}`);
      chip.onclick = () => { dialog.close(); person(who); };
      return chip;
    }));
  }
  $('#city-place-listen').onclick = () => open && speak(open);
  $('#city-place-share').onclick = () => open && share(open.street);
  $('#city-place-brief').onclick = () => open && copyBrief(open, dialog,
    open.block.error ? JSON.stringify(open.block.design) : open.block.source);
  dialog.addEventListener('close', () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); });

  const params = new URLSearchParams(location.search), wanted = params.get('world');
  if (params.get('city') === '1' || wanted) show(true).then(ok => {
    if (!ok) return;
    const street = wanted && layer.streets.find(item => worldSlug(item) === wanted);
    if (street) enter(street, street.focus);
    else if (wanted) notify(`No world named “${wanted.slice(0, 40)}” in this City snapshot yet. Showing the whole City.`);
    prefetch();
  });
}
