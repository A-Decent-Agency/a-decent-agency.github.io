import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDesign, parseNeighborhood } from '../js/block-design.js';

// The address book binds identities to files. Titles and repository names can change.
const DESIGN_FILE = /^(blocks|neighborhoods)\/[a-z0-9]+(?:-[a-z0-9]+)*\.json$/;

function designPath(file) {
  if (typeof file !== 'string' || !DESIGN_FILE.test(file)) throw new Error(`Not a City design file: ${file}`);
  return fileURLToPath(new URL(`../${file}`, import.meta.url));
}

export const designExists = file => existsSync(designPath(file));

// Issue a starter with each new address so every creator can open and edit a real file.
export function issueStarter(file, design) {
  const path = designPath(file);
  mkdirSync(dirname(path), { recursive: true });
  try {
    writeFileSync(path, `${JSON.stringify(design, null, 2)}\n`, { flag: 'wx' });
    return true;
  } catch (error) {
    if (error.code === 'EEXIST') return false;
    throw error;
  }
}

export function readDesign(file, published) {
  const path = designPath(file);
  const parse = file.startsWith('neighborhoods/') ? parseNeighborhood : parseDesign;
  const editor = `vscode://file${path.split('/').map(encodeURIComponent).join('/')}:1`;
  const github = published.has(file) ? `https://github.com/A-Decent-Agency/a-decent-agency.github.io/edit/main/${file}` : null;
  const source = readFileSync(path, 'utf8');
  try {
    return { file, editor, github, source, design: parse(source) };
  } catch (error) {
    return { file, editor, github, source, error: error.message };
  }
}
