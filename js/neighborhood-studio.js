import { centerpieces, grounds, parseNeighborhood } from './block-design.js';
import { copyBrief } from './block-studio.js';

const icons = { meadow: '🌿', grove: '🌳', plaza: '🏛️', island: '🏝️', dunes: '🏜️',
  pool: '💧', fountain: '⛲', tree: '🌸', crystal: '💎', stage: '🎤', fire: '🔥' };

export function neighborhoodStudio(root, renderLook) {
  const $ = selector => root.querySelector(selector);
  const ground = $('#ground'), centerpiece = $('#centerpiece'), accent = $('#hood-accent');
  const save = $('#hood-save'), output = $('output'), restore = $('#hood-restore');
  const file = $('#hood-file'), brief = $('#hood-brief'), github = $('#hood-github');
  let street, look, original, storageKey;
  for (const name of grounds) ground.append(new Option(`${icons[name]} ${name}`, name));
  for (const name of centerpieces) centerpiece.append(new Option(`${icons[name]} ${name}`, name));

  const source = () => `${JSON.stringify(look, null, 2)}\n`;
  function show(next) {
    look = next;
    ground.value = look.ground;
    centerpiece.value = look.centerpiece;
    accent.value = look.accent;
    if (save.hasAttribute('href')) URL.revokeObjectURL(save.href);
    save.href = URL.createObjectURL(new Blob([source()], { type: 'application/json' }));
    const unchanged = JSON.stringify(look) === JSON.stringify(original);
    try {
      if (unchanged) sessionStorage.removeItem(storageKey);
      else sessionStorage.setItem(storageKey, source());
      output.textContent = unchanged ? (street.hood?.starter ? 'Default look · Pick a ground and centerpiece.' : 'Original look · Preview only.')
        : 'Draft saved in this tab · Download to keep it.';
    } catch (error) {
      output.textContent = `Tab storage unavailable (${error.message}). Download before reloading.`;
    }
    renderLook(street, look);
  }
  const change = edit => show(parseNeighborhood(JSON.stringify({ ...look, ...edit })));
  ground.onchange = () => change({ ground: ground.value });
  centerpiece.onchange = () => change({ centerpiece: centerpiece.value });
  accent.oninput = () => change({ accent: accent.value });
  restore.onclick = () => show(original);
  brief.onclick = () => copyBrief({ block: street.hood }, root, source());
  return {
    open(next) {
      street = next;
      storageKey = `decent-city-neighborhood-v1:${street.id}`;
      original = street.look;
      $('#hood-title').textContent = `${street.name} Street`;
      save.download = street.hood?.file.split('/').pop() ?? 'neighborhood.json';
      $('code').textContent = street.hood?.file ?? 'Local preview only · No repository file';
      if (street.hood?.editor) file.href = street.hood.editor;
      else file.removeAttribute('href');
      brief.hidden = !street.hood?.editor;
      github.hidden = !street.hood?.github;
      if (street.hood?.github) github.href = street.hood.github;
      else github.removeAttribute('href');
      restore.textContent = street.hood?.error ? 'Use default' : 'Use original';
      $('textarea[readonly]').hidden = true;
      root.hidden = false;
      let draft;
      try {
        draft = sessionStorage.getItem(storageKey);
        show(draft ? parseNeighborhood(draft) : original);
      } catch (error) {
        show(original);
        if (draft) output.textContent = `Saved draft not restored: ${error.message}`;
      }
      if (street.hood?.error) output.textContent = `Default look shown: ${street.hood.error}`;
      ground.focus({ preventScroll: true });
    },
    close() {
      street = null;
      if (save.hasAttribute('href')) URL.revokeObjectURL(save.href);
      save.removeAttribute('href');
      root.hidden = true;
    }
  };
}
