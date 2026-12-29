import { agentBrief, MAX_DESIGN_BYTES, MAX_PARTS, motifs, parseDesign, shapes } from './block-design.js';

export async function copyBrief(place, parent, source) {
  const output = parent.querySelector('output'), manual = parent.querySelector('textarea[readonly]');
  const text = agentBrief(place.block.file, source);
  manual.hidden = true;
  try {
    await navigator.clipboard.writeText(text);
    output.textContent = 'Brief copied. Add your idea and give it to your coding agent.';
  } catch (error) {
    output.textContent = `Clipboard unavailable (${error.message}). Copy the brief below.`;
    manual.hidden = false;
    manual.value = text;
    manual.select();
  }
}

export function blockStudio(root, renderDesign) {
  const $ = selector => root.querySelector(selector);
  const source = $('#source'), save = $('#save'), output = $('output');
  const motif = $('#motif'), accent = $('#accent'), add = $('#add-part');
  const picker = $('#part'), shape = $('#shape'), color = $('#part-color'), spin = $('#spin');
  const coordinates = [...root.querySelectorAll('input[type=number]')];
  const brief = $('#draft-brief'), load = $('#load-design');
  const undo = $('#undo'), redo = $('#redo'), restore = $('#restore');
  let place, design, index, steps, cursor, storageKey;
  for (const name of motifs) motif.append(new Option(name, name));
  for (const name of shapes) shape.append(new Option(name, name));

  function clearDownload() {
    if (save.hasAttribute('href')) URL.revokeObjectURL(save.href);
    save.removeAttribute('href');
  }
  function showPart() {
    const part = design.parts[index];
    $('#dimensions').hidden = !part;
    if (!part) return;
    picker.value = String(index);
    shape.value = part.shape;
    color.value = part.color;
    spin.checked = !!part.spin;
    coordinates.forEach((input, i) => { input.value = part[i < 3 ? 'at' : 'size'][i%3]; });
  }
  function showControls() {
    motif.value = design.motif;
    accent.value = design.accent;
    add.disabled = design.parts.length >= MAX_PARTS;
    picker.replaceChildren(...design.parts.map((part, i) => new Option(`${i+1} · ${part.shape}`, i)));
    picker.hidden = !design.parts.length;
    index = Math.max(0, Math.min(index, design.parts.length - 1));
    showPart();
  }
  function saveDraft() {
    const original = source.value === place.block.source;
    try {
      if (original) sessionStorage.removeItem(storageKey);
      else sessionStorage.setItem(storageKey, source.value);
    } catch (error) {
      output.textContent = `Tab storage unavailable (${error.message}). Download before reloading.`;
      return;
    }
    output.textContent = original ? 'Original design · Preview only.' : 'Draft saved in this tab · Download to keep a copy.';
  }
  function update(record = true) {
    clearDownload();
    $('textarea[readonly]').hidden = true;
    try {
      design = parseDesign(source.value);
    } catch (error) {
      source.setAttribute('aria-invalid', 'true');
      $('fieldset').disabled = brief.disabled = true;
      undo.disabled = cursor < 0;
      redo.disabled = true;
      $('details').open = true;
      output.textContent = `${error.message}. Showing last valid view.`;
      return;
    }
    place.draft = source.value;
    if (record && steps[cursor] !== source.value) {
      steps.splice(cursor+1);
      steps.push(source.value);
      if (steps.length > 32) steps.shift();
      cursor = steps.length-1;
    }
    undo.disabled = cursor < 1;
    redo.disabled = cursor >= steps.length-1;
    source.setAttribute('aria-invalid', 'false');
    $('fieldset').disabled = brief.disabled = false;
    showControls();
    saveDraft();
    save.href = URL.createObjectURL(new Blob([source.value], { type: 'application/json' }));
    renderDesign(design);
  }
  function replay(distance) {
    if (source.getAttribute('aria-invalid') !== 'true') cursor += distance;
    source.value = steps[cursor];
    update(false);
  }
  undo.onclick = () => replay(-1);
  redo.onclick = () => replay(1);
  function change(edit) {
    const next = structuredClone(design);
    edit(next, next.parts[index]);
    const json = JSON.stringify(next, null, 2);
    try {
      parseDesign(json);
    } catch (error) {
      showControls();
      output.textContent = `Change not applied: ${error.message}`;
      return;
    }
    source.value = json;
    update();
  }
  motif.onchange = () => change(next => { next.motif = motif.value; });
  accent.oninput = () => change(next => { next.accent = accent.value; });
  add.onclick = () => change(next => {
    index = next.parts.length;
    const at = [(index%5-2)*7, index < 25 ? 32 : 45, (Math.floor(index/5)%5-2)*7];
    next.parts.push({ shape: 'crystal', at, size: [6, 10, 6], color: next.accent, spin: true });
  });
  picker.onchange = () => { index = Number(picker.value); showPart(); };
  shape.onchange = () => change((_, part) => { part.shape = shape.value; });
  color.oninput = () => change((_, part) => { part.color = color.value; });
  spin.onchange = () => change((_, part) => { part.spin = spin.checked; });
  coordinates.forEach((input, i) => {
    input.onchange = () => change((_, part) => { part[i < 3 ? 'at' : 'size'][i%3] = input.valueAsNumber; });
  });
  $('#remove-part').onclick = () => change(next => { next.parts.splice(index, 1); });
  source.oninput = () => update();
  brief.onclick = () => copyBrief(place, root, source.value);
  restore.onclick = () => {
    source.value = place.block.error ? JSON.stringify(place.design, null, 2) : place.block.source;
    update();
  };
  load.onchange = async () => {
    const [file] = load.files;
    if (!file) return;
    load.value = '';
    const target = place, previous = source.value;
    let text;
    try {
      if (file.size > MAX_DESIGN_BYTES) throw new Error('Keep the design under 16 KiB');
      text = await file.text();
      parseDesign(text);
    } catch (error) {
      if (place === target) output.textContent = `File not imported: ${error.message}`;
      return;
    }
    if (place !== target) return;
    if (source.value !== previous) {
      output.textContent = 'File not imported: the design changed while reading it.';
      return;
    }
    source.value = text;
    update();
  };
  return {
    open(project) {
      place = project;
      index = 0;
      storageKey = `decent-city-draft-v1:${place.id}`;
      steps = place.block.error ? [] : [place.block.source];
      cursor = steps.length - 1;
      root.hidden = false;
      root.scrollTop = 0;
      $('details').open = false;
      $('code').textContent = place.block.file;
      const file = $('#draft-file');
      if (place.block.editor) {
        file.href = place.block.editor;
        file.title = 'Edit the original in VS Code';
      } else {
        file.removeAttribute('href');
        file.removeAttribute('title');
      }
      restore.textContent = place.block.error ? 'Use garden' : 'Use original';
      brief.hidden = !place.block.editor;
      save.download = place.block.file.split('/').pop();
      let draft;
      try {
        draft = sessionStorage.getItem(storageKey);
      } catch (error) {
        output.textContent = `Could not read this tab's draft: ${error.message}`;
      }
      source.value = place.draft ?? draft ?? place.block.source;
      design = place.design;
      showControls();
      update();
      (brief.disabled ? source : motif).focus({ preventScroll: true });
    },
    close() {
      place = null;
      clearDownload();
      root.hidden = true;
    }
  };
}
