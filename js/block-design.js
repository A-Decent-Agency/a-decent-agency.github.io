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

export function agentBrief(file, source) {
  const draft = source === undefined ? '' : `\nStart from this validated preview:\n${JSON.stringify(parseDesign(source))}\n`;
  return `Customize my DecentCity landmark. Change only ${file}. Read blocks/README.md first.
Work on a feature branch in your own checkout. Preserve any existing edits.
Keep the existing Office progress structure and Canopy identity intact. Use the approved JSON shapes, not code, remote assets or links.
Run node --test tests/blocks.test.js and preview the result at street and overview scales. Show me the diff and wait for approval before pushing or opening a PR.
${draft}My design idea: `;
}
