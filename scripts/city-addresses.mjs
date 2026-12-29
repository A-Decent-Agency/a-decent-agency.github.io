import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { MAX_PROJECTS } from '../js/streets.js';

const BOOK = new URL('../data/city-addresses.json', import.meta.url);

export function slugify(name) {
  return String(name).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').slice(0, 48).replace(/^-+|-+$/g, '') || 'untitled';
}

// Deeds outlive publications. A creator's slot is never reissued; a withdrawn
// project's lot and file stay reserved until that creator needs the lot again.
export function extendAddresses(book, creators, { firstPublished = new Map(), exists = () => false } = {}) {
  if (book?.version !== 1 || !Array.isArray(book.streets)) throw new Error('Unsupported City address book.');
  const streets = structuredClone(book.streets);
  const files = new Set(streets.flatMap(street => [street.neighborhood, ...street.projects.map(lot => lot.block)]));
  function claim(folder, name) {
    for (let n = 1; ; n++) {
      const file = `${folder}/${slugify(name)}${n > 1 ? `-${n}` : ''}.json`;
      if (!files.has(file) && !exists(file)) {
        files.add(file);
        return file;
      }
    }
  }
  const since = creator => firstPublished.get(creator.id) ?? '';
  const newcomers = creators.filter(creator => !streets.some(street => street.id === creator.id))
    .sort((a, b) => since(a).localeCompare(since(b)) || a.id.localeCompare(b.id));
  let next = Math.max(-1, ...streets.map(street => street.slot)) + 1;
  for (const creator of newcomers) {
    streets.push({ id: creator.id, slot: next++, neighborhood: claim('neighborhoods', creator.name), projects: [] });
  }
  for (const creator of creators) {
    const street = streets.find(entry => entry.id === creator.id);
    const current = new Set(creator.projects.map(project => project.id));
    for (const project of creator.projects) {
      if (street.projects.some(lot => lot.id === project.id)) continue;
      const used = new Set(street.projects.filter(lot => current.has(lot.id)).map(lot => lot.slot));
      let slot = 0;
      while (used.has(slot)) slot++;
      if (slot >= MAX_PROJECTS) throw new Error(`${creator.name} Street has no free lot.`);
      street.projects = street.projects.filter(lot => lot.slot !== slot);
      street.projects.push({ id: project.id, slot, block: claim('blocks', project.name) });
    }
    street.projects.sort((a, b) => a.slot - b.slot);
  }
  return { book: { version: 1, streets }, newcomers };
}

export function readBook() {
  return JSON.parse(readFileSync(BOOK, 'utf8'));
}

export function writeBook(book) {
  const draft = new URL(`${BOOK.href}.tmp`);
  writeFileSync(draft, `${JSON.stringify(book, null, 2)}\n`);
  renameSync(draft, BOOK);
}
