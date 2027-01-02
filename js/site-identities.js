import { ENS_PUBLICATION } from './ens-publication.js';

// Curated public identities, not a name/keyword classifier. Revisions pin artwork provenance.
const entries = [
  ['canopy', 'DecentCanopy', 'CN', '#74dfb4', '9a8777e8f0e7dbfaa65352b0f00fd5fbce5d7d99',
    'assets/decentcanopy-ens-avatar.jpg', 'Project ENS avatar artwork', 'index.html',
    'PVTI_lADODD7ovc4Bn91hzhCOGZs'],
  ['busking', 'DecentBusking', 'BK', '#f0bd70', '7c3658a2079dd720823702dcd39805cb1e7d49e8',
    'img/hat.svg', 'Project favicon', 'index.html',
    'PVTI_lADODD7ovc4Bn91hzhCOGeI'],
  ['bignuten', 'BigNuten_Vanilla', 'BN', '#cfaaef', '8eb8d1314af929109724731d9794b93db6505811',
    'img/BigNuten.png', 'Project logo', 'index.html',
    'PVTI_lADODD7ovc4Bn91hzhCOGi4'],
  ['head', 'DecentHead', 'HD', '#8ddbea', '3b2a72f7f8c49fb2af89ea7df2ead8e338e0e870',
    'img/ens/head-avatar.png', 'Project artwork (Supporter front adaptation)',
    'https://github.com/TheJollyLaMa/DecentHead/commit/9aa196caf305588b9a677fb1b6dc7db784fdb932',
    'PVTI_lADODD7ovc4Bn91hzhCOHro'],
  ['market', 'DecentMarket', 'MK', '#f3ce76', '76afe7491cee4767048b2270dfe9dd8135984006',
    'img/ens/market-avatar.png', 'Prepared project identity artwork; not proof of published ENS',
    'data/market-ens.json', 'PVTI_lADODD7ovc4Bn91hzhCOH4g'],
  ['voyager', 'DecentVoyager', 'DV', '#68d9e8', 'c6ae5845728c91f1c4ba28dbe806713e6dc4c9de',
    'src/assets/brand/voyager-disc.png', 'Project Mandelblum disc', 'README.md', ''],
];

const identities = entries.map(([id, name, monogram, color, revision, path, description, evidence, portfolioId]) => {
  const repository = `TheJollyLaMa/${name}`;
  const repositoryUrl = `https://github.com/${repository}`;
  return {
    id, name, repository, repositoryUrl, portfolioId,
    fallback: { monogram, color, description: 'Local wayfinding badge, not an official logo' },
    artwork: {
      url: `https://raw.githubusercontent.com/${repository}/${revision}/${path}`,
      alt: `${name}: ${description}`, description,
      provenance: {
        sourceUrl: `${repositoryUrl}/blob/${revision}/${path}`,
        evidenceUrl: evidence.startsWith('https:') ? evidence : `${repositoryUrl}/blob/${revision}/${evidence}`,
        revision, verifiedAt: '2026-10-23', visibility: 'public',
        attribution: 'The Jolly LaMa / A Decent Agency',
        license: 'CC-BY-4.0',
        licenseUrl: `${repositoryUrl}/blob/${revision}/LICENSES/CC-BY-4.0.txt`,
        modified: false,
      },
    },
  };
});

export { ENS_PUBLICATION };
export const PROJECT_MURALS = {};
export const PUBLISHED_PROJECTS = ENS_PUBLICATION.projects.filter(project => project.repository);
const donor = `https://github.com/TheJollyLaMa/DecentCanopy/blob/${ENS_PUBLICATION.revision}`;
for (const project of PUBLISHED_PROJECTS) {
  const profile = ENS_PUBLICATION.profiles[project.names[0]];
  const existing = identities.find(identity => identity.repository === project.repository);
  const artwork = {
    url: profile.artwork.avatar.local, alt: `${project.name}: published ENS avatar`,
    description: 'Approved ENS artwork, resized WebP preview',
    provenance: {
      sourceUrl: `${donor}/${profile.artwork.avatar.local}`, evidenceUrl: ENS_PUBLICATION.source,
      revision: ENS_PUBLICATION.revision, verifiedAt: ENS_PUBLICATION.verifiedAt, visibility: 'public',
      attribution: 'The Jolly LaMa / A Decent Agency', license: 'CC-BY-4.0',
      licenseUrl: `${donor}/LICENSES/CC-BY-4.0.txt`, modified: true,
    },
  };
  if (existing) existing.artwork = artwork;
  else identities.push({
    id: project.id, name: project.name, repository: project.repository,
    repositoryUrl: `https://github.com/${project.repository}`, portfolioId: '',
    fallback: { monogram: project.name.replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase(),
      color: '#71e6d0', description: 'Local wayfinding badge, not an official logo' },
    artwork,
  });
  PROJECT_MURALS[project.repository] = {
    url: profile.artwork.header.local, alt: `${project.name}: published ENS banner`,
    source: `${donor}/${profile.artwork.header.local}`, license: artwork.provenance.licenseUrl, modified: true,
  };
}
// DecentBaskets has no ENS publication yet; its artwork is the Canopy project front (Supporter #91), pinned where it was added.
const BASKETS_ART = '70147c454b5703d0de9f8fd450db5b490ee66ab5';
const basketsSource = `https://github.com/TheJollyLaMa/DecentCanopy/blob/${BASKETS_ART}`;
identities.push({
  id: 'baskets', name: 'DecentBaskets', repository: 'TheJollyLaMa/DecentBaskets',
  repositoryUrl: 'https://github.com/TheJollyLaMa/DecentBaskets', portfolioId: '',
  fallback: { monogram: 'DB', color: '#85e8b2', description: 'Local wayfinding badge, not an official logo' },
  artwork: {
    url: `https://raw.githubusercontent.com/TheJollyLaMa/DecentCanopy/${BASKETS_ART}/assets/creator-canopy/logos/decent-baskets.webp`,
    alt: 'DecentBaskets: a neon umbrella basket of Agency icons', description: 'Canopy project front and Supporter #91 artwork',
    provenance: {
      sourceUrl: `${basketsSource}/assets/creator-canopy/logos/decent-baskets.webp`,
      evidenceUrl: `${basketsSource}/assets/creator-canopy/logos/art-credits.txt`,
      revision: BASKETS_ART, verifiedAt: '2027-01-02', visibility: 'public',
      attribution: 'The Jolly LaMa / A Decent Agency', license: 'CC-BY-4.0',
      licenseUrl: `${basketsSource}/LICENSES/CC-BY-4.0.txt`, modified: false,
    },
  },
});

export function publishedENS(project) {
  if (!project || project.entityId || privateItem(project)) return null;
  const repository = repositoryFrom(project.repository);
  if (repository === 'thejollylama/decentagency') return structuredClone({
    repository: project.repository, name: 'A Decent Agency', names: [ENS_PUBLICATION.parent],
    profile: ENS_PUBLICATION.profiles[ENS_PUBLICATION.parent],
  });
  const entry = PUBLISHED_PROJECTS.find(entry => entry.repository.toLowerCase() === repository);
  return entry ? structuredClone({ ...entry, profile: ENS_PUBLICATION.profiles[entry.names[0]] }) : null;
}

function repositoryFrom(value) {
  if (typeof value !== 'string') return null;
  if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(value)) return value.toLowerCase();
  try {
    const url = new URL(value);
    if (url.origin !== 'https://github.com' || url.username || url.password || url.search || url.hash) return null;
    const match = url.pathname.match(/^\/([\w.-]+\/[\w.-]+)(?:\/(?:issues|pull)\/\d+)?\/?$/);
    return match?.[1].toLowerCase() || null;
  } catch { return null; }
}

function privateItem(item) {
  return Boolean(item?.private || item?.bodyRedacted || item?.redacted || item?.isPrivate || item?.repository?.isPrivate);
}

function publicProject(item) {
  if (!item || privateItem(item)) return null;
  const repository = repositoryFrom(item.repository) || repositoryFrom(item.url);
  const linked = identities.find(identity => identity.repository.toLowerCase() === repository);
  if (linked) return { ...structuredClone(linked), association: 'Explicit public repository reference',
    associationEvidence: { itemId: item.id || '', repositoryUrl: linked.repositoryUrl, source: 'repository-reference' } };
  // Only these reviewed portfolio IDs may supply a draft association. A mention in arbitrary notes is not ownership.
  if (item.fields?.Kind !== 'Portfolio' || typeof item.body !== 'string') return null;
  const identity = identities.find(identity => identity.portfolioId && identity.portfolioId === item.id &&
    new RegExp(`https://github\\.com/${identity.repository}(?=[\\s/#)?]|$)`, 'i').test(item.body));
  return identity ? { ...structuredClone(identity), association: 'Reviewed public portfolio ID and repository link',
    associationEvidence: { itemId: item.id, repositoryUrl: identity.repositoryUrl, source: 'reviewed-portfolio' } } : null;
}

function generic(kind, label) {
  const milestone = kind === 'milestone';
  return {
    kind, label, projects: [], artwork: null,
    fallback: { monogram: milestone ? 'MS' : kind === 'private' ? '—' : 'WS',
      color: milestone ? '#f0b878' : '#8ba3bd',
      description: milestone ? 'Milestone route gate, not a repository' : 'Unbranded planning site' },
  };
}

/** Pure, offline metadata. Never interprets titles, dependency prose, workstreams or ENS as project ownership. */
export function itemIdentity(item) {
  if (privateItem(item)) return generic('private', 'Private / redacted item');
  if (item?.fields?.Kind === 'Milestone') return generic('milestone', item.title || 'Milestone');
  const project = publicProject(item);
  return project ? {
    kind: 'repository', label: project.name, projects: [project],
    artwork: project.artwork, fallback: project.fallback,
  } : generic('unassigned', 'No verified project identity');
}

/** A workstream can contain several repositories; it must not inherit one member's logo as its owner. */
export function siteIdentity(site) {
  if (privateItem(site)) return generic('private', 'Private / redacted site');
  if (site?.type === 'milestone') return generic('milestone', site.title || 'Milestone');
  if (site?.type === 'repository' && site.project?.repository && !site.project.entityId) {
    const identity = itemIdentity({ repository: site.project.repository });
    if (identity.kind === 'repository') return identity;
    return { ...generic('repository', site.title || site.project.name), fallback: {
      monogram: (site.title || site.project.name || 'RE').replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase(),
      color: site.project.color || '#8ba3bd', description: 'Local project wayfinding badge; no reviewed artwork on file'
    } };
  }
  if (!Array.isArray(site?.items)) return itemIdentity(site);
  const projects = new Map();
  for (const item of site.items) {
    const identity = itemIdentity(item);
    for (const project of identity.projects) projects.set(project.id, project);
  }
  if (site.type === 'repository' && projects.size === 1 &&
      site.items.every(item => itemIdentity(item).projects[0]?.id === [...projects.keys()][0])) {
    const project = [...projects.values()][0];
    return { kind: 'repository', label: project.name, projects: [project], artwork: project.artwork, fallback: project.fallback };
  }
  return { ...generic('workstream', site.title || 'Workstream yard'), projects: [...projects.values()] };
}

/** Only pinned, reviewed image sources are eligible for rendering; rejects owner avatars and arbitrary URLs. */
export function isSafeArtworkUrl(value) {
  return typeof value === 'string' && identities.some(identity => identity.artwork.url === value);
}
