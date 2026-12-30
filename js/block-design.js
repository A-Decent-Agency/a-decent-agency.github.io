export const motifs = ['garden', 'mandala', 'stage', 'directory', 'canopy', 'busker', 'tea', 'gym', 'gallery', 'mosaic', 'greenhouse', 'language', 'custom'];
export const shapes = ['box', 'sphere', 'column', 'cone', 'ring', 'crystal'];
export const MAX_PARTS = 48;
export const MAX_DESIGN_BYTES = 16384;

function fields(object, allowed, label) {
  if (!object || typeof object !== 'object' || Array.isArray(object)) throw new Error(`${label}: expected an object`);
  for (const key of Object.keys(object)) {
    if (!allowed.includes(key)) throw new Error(`${label}: unsupported field "${key}"`);
  }
}

function color(value, label) {
  if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) throw new Error(`${label}: use #RRGGBB`);
}

export function parseDesign(source) {
  if (new TextEncoder().encode(source).length > MAX_DESIGN_BYTES) throw new Error('Keep the design under 16 KiB');
  const design = JSON.parse(source);
  fields(design, ['motif', 'accent', 'parts'], 'Design');
  if (!motifs.includes(design.motif)) throw new Error(`Choose a motif: ${motifs.join(', ')}`);
  color(design.accent, 'Accent');
  if (!Array.isArray(design.parts) || design.parts.length > MAX_PARTS) throw new Error(`Use an array of up to ${MAX_PARTS} parts`);
  design.parts.forEach((part, index) => {
    const label = `Part ${index + 1}`;
    fields(part, ['shape', 'at', 'size', 'color', 'spin'], label);
    if (!shapes.includes(part.shape)) throw new Error(`${label}: choose ${shapes.join(', ')}`);
    color(part.color, label);
    for (const vector of [part.at, part.size]) {
      if (!Array.isArray(vector) || vector.length !== 3 || !vector.every(Number.isFinite)) {
        throw new Error(`${label}: at and size each need three numbers`);
      }
    }
    if (part.spin !== undefined && typeof part.spin !== 'boolean') throw new Error(`${label}: spin must be boolean`);
    const [x, y, z] = part.at, [w, h, d] = part.size;
    const radius = part.spin ? Math.hypot(w, d) / 2 : 0;
    if (Math.min(w, h, d) < .1 || Math.abs(x) + (radius || w/2) > 21 ||
        Math.abs(z) + (radius || d/2) > 21 || y-h/2 < 0 || y+h/2 > 52) {
      throw new Error(`${label}: stay inside x/z ±21 and height 0–52, including rotation; minimum size 0.1`);
    }
  });
  return design;
}

export const grounds = ['meadow', 'grove', 'plaza', 'island', 'dunes'];
export const centerpieces = ['pool', 'fountain', 'tree', 'crystal', 'stage', 'fire'];
export const MAX_NEIGHBORHOOD_BYTES = 2048;

export function parseNeighborhood(source) {
  if (new TextEncoder().encode(source).length > MAX_NEIGHBORHOOD_BYTES) throw new Error('Keep the neighborhood under 2 KiB');
  const look = JSON.parse(source);
  fields(look, ['ground', 'centerpiece', 'accent'], 'Neighborhood');
  if (!grounds.includes(look.ground)) throw new Error(`Choose a ground: ${grounds.join(', ')}`);
  if (!centerpieces.includes(look.centerpiece)) throw new Error(`Choose a centerpiece: ${centerpieces.join(', ')}`);
  color(look.accent, 'Accent');
  return look;
}

export const defaultNeighborhood = accent => ({ ground: 'meadow', centerpiece: 'pool', accent });

// A starter suggests a preset from the signed project text. It claims nothing about the project.
const hints = [
  ['greenhouse', /regen|\broots?\b|grow|garden|plant|farm|seed|\becolog|soil|permacultur/],
  ['busker', /busk|radio|jukebox/],
  ['stage', /music|concert|\bband\b|song|stage|perform|festival/],
  ['directory', /\bnames?\b|\bens\b|domain|directory|identity|registry/],
  ['tea', /\btea\b|chai|caf[eé]/],
  ['mandala', /mandala|sacred|geometr|meditat/],
  ['gallery', /\barts?\b|artist|gallery|\bnfts?\b|paint|photo|museum/],
  ['language', /languag|\blang\b|translat|dictionar/],
  ['gym', /\bgym\b|fitness|sport|workout/],
  ['mosaic', /mosaic|collage|quilt/],
  ['canopy', /canopy|forest|jungle/]
];

export function starterDesign({ name = '', description = '' }, accent, slot = 0) {
  const text = `${name} ${description}`.toLowerCase();
  const motif = hints.find(([, pattern]) => pattern.test(text))?.[0] ?? motifs[slot % (motifs.length - 1)];
  return { motif, accent, parts: [] };
}

export function agentBrief(file, source) {
  const neighborhood = file.startsWith('neighborhoods/');
  const parse = neighborhood ? parseNeighborhood : parseDesign;
  const draft = source === undefined ? '' : `\nStart from this validated preview:\n${JSON.stringify(parse(source))}\n`;
  return `Customize my DecentCity ${neighborhood ? 'neighborhood' : 'landmark'}. Change only ${file}. Read blocks/README.md first.
Work on a feature branch in your own checkout. Preserve any existing edits.
Keep the existing Office progress structure and Canopy identity intact. Use the approved JSON shapes, not code, remote assets or links.
Run node --test tests/blocks.test.js and preview the result at street and overview scales. Show me the diff and wait for approval before pushing or opening a PR.
${draft}My design idea: `;
}
