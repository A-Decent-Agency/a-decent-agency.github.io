import { LANDMARKS } from '../js/project-campus.js';
import { PROJECT_MURALS } from '../js/site-identities.js';
import { featuredEdition } from '../js/version-mints.js';
import { isDeliveredVersion, mintArtworkPath } from '../js/progress-feed.js';
import { extendAddresses } from './city-addresses.mjs';

export const CANOPY_REPO = 'https://github.com/TheJollyLaMa/DecentCanopy.git';
export const HOST = 'decent-creator:0x807061df657a7697c04045da7d16d941861caabc';

// Every read is pinned to one Canopy commit so the index and catalog agree.
export async function fetchCanopy(commit) {
  if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error('Canopy main not found');
  const read = async file => {
    const response = await fetch(`https://raw.githubusercontent.com/TheJollyLaMa/DecentCanopy/${commit}/data/${file}.json`,
      { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`${file}.json HTTP ${response.status}`);
    return response.json();
  };
  const [index, map] = await Promise.all([read('decent-creators'), read('agency-map')]);
  return { commit, index, catalog: map.projects };
}

function project(context, record, { name, key, description, image, repositories, website }) {
  const { records, catalog, progress, signedCatalogId } = context;
  const catalogId = signedCatalogId(record.wallet, key);
  const repository = catalog.find(item => catalogId && item.id === catalogId)?.repo ||
    repositories?.[0]?.slice('https://github.com/'.length) || '';
  const landmark = LANDMARKS.find(item => item.repository.toLowerCase() === repository.toLowerCase());
  const observation = progress.repositories.find(item => item.repository.toLowerCase() === repository.toLowerCase());
  const evidence = observation?.state === 'available' ? {
    repository: observation.repository, structures: observation.structures, codeBytes: observation.codeBytes,
    versions: observation.versions.filter(version => isDeliveredVersion(version, observation.repository)).map(({ tag }) => ({ tag }))
  } : null;
  const version = evidence && featuredEdition({ project: { repository: evidence.repository } }, progress);
  const edition = version && { token: version.tokenId, image: mintArtworkPath(version.storefront, 'front'), receipt: version.evidenceUrl };
  return { id: records.projectId(record.wallet, key), key, name, description, image: records.publicArtwork(image),
    website: website ? records.publicArtwork(website) : '', edition,
    banner: records.projectBanner(record, key) || (catalogId === 'decent-canopy' ? '' : PROJECT_MURALS[observation?.repository]?.url),
    repository: observation?.repository || repository, form: landmark?.form, color: landmark?.color, evidence };
}

// Verified creators become streets. Addresses only ever grow; nothing moves.
export function canopyStreets({ records, verifyMessage, signedCatalogId = () => '', progress, index, catalog, book, exists }) {
  const { creators } = records.verifyPublicIndex(index, verifyMessage);
  const firstPublished = new Map();
  for (const { wallet, status, updatedAt } of index.publications ?? []) {
    const id = `decent-creator:${wallet}`;
    if (status === 'published' && !(firstPublished.get(id) <= updatedAt)) firstPublished.set(id, updatedAt);
  }
  const context = { records, catalog, progress, signedCatalogId };
  const streets = creators.map(({ record }) => ({
    id: `decent-creator:${record.wallet}`, name: record.name,
    avatar: records.publicArtwork(record.avatar), header: records.creatorIdentity(record).header,
    projects: record.projects.map(item => project(context, record, item))
  }));
  const extended = extendAddresses(book, streets, { firstPublished, exists });
  const deeds = new Map(extended.book.streets.map(deed => [deed.id, deed]));
  for (const street of streets) {
    const deed = deeds.get(street.id);
    street.slot = deed.slot;
    for (const item of street.projects) item.slot = deed.projects.find(lot => lot.id === item.id).slot;
    street.projects.sort((a, b) => a.slot - b.slot);
  }
  streets.sort((a, b) => a.slot - b.slot);
  return { streets, deeds, ...extended };
}

// Island order counts every non-host deed, including withdrawn ones, so islands never shift.
export function officeSnapshot({ commit, streets, book }) {
  const deeds = book.streets.filter(deed => deed.id !== HOST).map(deed => deed.slot).sort((a, b) => a - b);
  return {
    version: 1, canopy: commit, host: HOST,
    streets: streets.map(street => {
      const deed = book.streets.find(entry => entry.id === street.id);
      return {
        ...street, island: street.id === HOST ? null : deeds.indexOf(deed.slot), neighborhood: deed.neighborhood,
        projects: street.projects.map(item => ({ ...item, block: deed.projects.find(lot => lot.id === item.id).block }))
      };
    })
  };
}
