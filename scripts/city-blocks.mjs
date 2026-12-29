import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseDesign } from '../js/block-design.js';

// Bind the pinned pilot lots outside the editable artwork. Titles and repository names can change.
const lots = new Map([
  ['c3ca1e7b-28e0-4a72-be70-10e04a5354ec', 'w8w-mandala'],
  ['2a3501b7-4f19-4b34-8442-73dfd1e952ee', 'impact-concerts'],
  ['aebefcea-6bfd-41b1-8d8e-6c0a033f0c23', 'good-name-service'],
  ['0e78af11-6bb7-4907-aeb4-23f6ce3ed0e6', 'decent-canopy'],
  ['cd695985-650e-472e-8f3b-64cbb9a7f682', 'decent-busking'],
  ['bb15e18e-41de-4f79-9479-9ebcc3e5e467', 'green-tea-party'],
  ['b5053fb2-dfa8-4716-a53f-d7c8376daf6b', 'big-nuten'],
  ['28377fac-88b3-46a0-8d04-5939caf3868e', 'artfi'],
  ['606f2aed-eb5b-40bb-841f-1abadca8f811', 'qart-code'],
  ['d7b0625b-6c51-4e32-acfc-9fb8491e1b01', 'green-tea-hut'],
  ['office-dlang', 'dlang']
]);

export function blockFile(key) {
  const slug = lots.get(key);
  if (!slug) throw new Error(`No pilot lot assigned to ${key}`);
  return `blocks/${slug}.json`;
}

export const pilotKeys = [...lots.keys()];

export function readBlock(key, published) {
  const file = blockFile(key);
  const path = fileURLToPath(new URL(`../${file}`, import.meta.url));
  const editor = `vscode://file${path.split('/').map(encodeURIComponent).join('/')}:1`;
  const github = published.has(file) ? `https://github.com/A-Decent-Agency/a-decent-agency.github.io/edit/main/${file}` : null;
  let source;
  try {
    source = readFileSync(path, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const garden = { motif: 'garden', accent: '#79efbe', parts: [] };
    return { file, github, source: JSON.stringify(garden, null, 2), design: garden, error: `Missing ${file}` };
  }
  try {
    return { file, editor, github, source, design: parseDesign(source) };
  } catch (error) {
    return { file, editor, github, source, error: error.message };
  }
}
