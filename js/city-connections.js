// Who works with whom, and which Base contracts tie the worlds together.
// Shared by the hourly sync (Node) and the City layer (browser); no DOM or network here.

export const PEOPLE_KINDS = {
  collaborator: { icon: '🤝', color: '#71e6d0', label: 'commits in the repository (a copy counts only its own commits)' },
  tagged: { icon: '🏷️', color: '#e5c583', label: 'assigned or @-mentioned' },
  discussed: { icon: '💬', color: '#aa8bea', label: 'opened or joined issues or discussions more than once' },
  integrated: { icon: '✅', color: '#8fe388', label: 'pull request merged' },
  payroll: { icon: '◇', color: '#ee92af', label: 'registered with the payroll bot' }
};
export const WINDOW_DAYS = 120;
// One passing comment is not a connection: a 💬 line needs at least this many posts in the window.
export const DISCUSSED_MIN = 2;
const BOTS = new Set(['copilot', 'github-actions', 'dependabot', 'web-flow', 'ghost']);
const LOGIN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

export const isBot = user => !user?.login || user.type === 'Bot' || /\[bot\]$/i.test(user.login)
  || BOTS.has(user.login.toLowerCase()) || !LOGIN.test(user.login);
export function mentions(text) {
  const found = new Set();
  for (const match of String(text || '').matchAll(/(?:^|[\s(>[,;:!?"'])@([a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38})(?![\w-])/gi)) found.add(match[1]);
  return [...found];
}
const short = (value, length = 140) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, length);
const newest = (key) => (a, b) => String(b[key]).localeCompare(String(a[key]));

// One repository's raw GitHub reads become a small public summary plus people edges.
export function summarizeRepository({ repository, issues = [], comments = [], contributors = [], discussions = [] }) {
  const edges = new Map(), seen = new Map();
  const actor = user => {
    if (isBot(user)) return null;
    const key = user.login.toLowerCase();
    if (!seen.has(key)) seen.set(key, { login: user.login, avatar: user.avatar_url || user.avatarUrl || '' });
    return seen.get(key).login;
  };
  const touch = (login, kind, at, url) => {
    if (!login) return;
    const key = `${login.toLowerCase()}|${kind}`, edge = edges.get(key) || { person: login, repository, kind, count: 0, last: '', url: '' };
    edge.count += 1;
    if (String(at || '') >= edge.last) { edge.last = String(at || ''); edge.url = url || edge.url; }
    edges.set(key, edge);
  };
  const pending = [];
  for (const user of contributors) touch(actor(user), 'collaborator', user.at || '', `https://github.com/${repository}/commits?author=${user.login}`);
  for (const item of issues) {
    const url = item.html_url, at = item.updated_at, merged = item.pull_request?.merged_at;
    const author = actor(item.user), humans = (item.assignees || []).map(actor).filter(Boolean);
    if (merged) for (const login of author ? [author] : humans) touch(login, 'integrated', merged, url);
    if (!merged) touch(author, 'discussed', item.created_at, url);
    for (const login of humans) if (login !== author || !item.pull_request) touch(login, 'tagged', at, url);
    pending.push([item.body, at, url]);
  }
  for (const comment of comments) { touch(actor(comment.user), 'discussed', comment.created_at, comment.html_url); pending.push([comment.body, comment.created_at, comment.html_url]); }
  for (const topic of discussions) {
    touch(actor(topic.author), 'discussed', topic.updatedAt, topic.url);
    pending.push([topic.body, topic.updatedAt, topic.url]);
    for (const reply of topic.comments?.nodes || []) { touch(actor(reply.author), 'discussed', topic.updatedAt, topic.url); pending.push([reply.body, topic.updatedAt, topic.url]); }
  }
  const work = issues.map(item => ({ number: item.number, title: short(item.title), url: item.html_url, updatedAt: item.updated_at,
    createdAt: item.created_at, by: actor(item.user) || item.user?.login || '', assignees: (item.assignees || []).map(actor).filter(Boolean),
    labels: (item.labels || []).map(label => short(label.name || label, 30)).slice(0, 3), pull: Boolean(item.pull_request),
    state: item.state, reason: item.state_reason || '', mergedAt: item.pull_request?.merged_at || '', closedAt: item.closed_at || '', draft: Boolean(item.draft) }));
  const open = work.filter(item => item.state === 'open' && !item.pull).sort(newest('updatedAt'));
  const building = work.filter(item => item.state === 'open' && item.pull).sort(newest('updatedAt'));
  const merged = work.filter(item => item.mergedAt).sort(newest('mergedAt'));
  const closed = work.filter(item => !item.pull && item.state === 'closed' && item.reason !== 'not_planned').sort(newest('closedAt'));
  const trim = ({ state, reason, pull, ...item }) => item;
  return {
    summary: { repository, state: 'available', counts: { open: open.length, building: building.length, merged: merged.length, closed: closed.length },
      open: open.slice(0, 6).map(trim), building: building.slice(0, 4).map(trim), merged: merged.slice(0, 6).map(trim), closed: closed.slice(0, 3).map(trim) },
    edges: [...edges.values()].filter(edge => edge.kind !== 'discussed' || edge.count >= DISCUSSED_MIN), people: [...seen.values()], pendingMentions: pending
  };
}

const lower = value => String(value || '').toLowerCase();
// Contracts come from Canopy's reviewed Base ledger; payroll from its contributor registry.
export function contractNodes({ inventory, names = {}, routerAddress = '' }, repositories) {
  const known = new Map(repositories.map(repository => [lower(repository), repository]));
  const reverse = new Map(Object.entries(names.current || {}).map(([name, address]) => [lower(address), name]));
  const repoOf = new Map((inventory?.projects || []).map(project => [project.id, known.get(lower(project.repo))]));
  const nodes = new Map();
  for (const link of inventory?.links || []) {
    const repository = repoOf.get(link.project), address = lower(link.address);
    if (!repository || link.kind === 'historical' || !/^0x[\da-f]{40}$/.test(address)) continue;
    const node = nodes.get(address) || { address, name: reverse.get(address) || link.name || address, label: link.name || '', links: [] };
    if (!node.links.some(item => item.repository === repository)) node.links.push({ repository, kind: link.kind, role: short(link.role, 80) });
    nodes.set(address, node);
  }
  const router = lower(routerAddress);
  if (/^0x[\da-f]{40}$/.test(router) && !nodes.has(router)) nodes.set(router, { address: router, name: reverse.get(router) || 'payroll settlements router', label: 'Payroll', links: [] });
  return [...nodes.values()].sort((a, b) => b.links.length - a.links.length || a.name.localeCompare(b.name));
}

export function buildConnections({ checkedAt, reads, canopy = {}, streets = [], repositories }) {
  const people = new Map(), edges = [], summaries = [], texts = [];
  for (const read of reads) {
    if (read.error) { summaries.push({ repository: read.repository, state: 'unavailable', reason: short(read.error, 80) }); continue; }
    const result = summarizeRepository(read);
    summaries.push(result.summary);
    edges.push(...result.edges);
    for (const person of result.people) if (!people.has(person.login.toLowerCase()) || person.avatar) people.set(person.login.toLowerCase(), person);
    texts.push(...result.pendingMentions.map(entry => [read.repository, ...entry]));
  }
  // Only people already seen acting somewhere count as tagged, so code like `@media` is never a person.
  const byKey = new Map();
  for (const edge of edges) byKey.set(`${edge.person.toLowerCase()}|${edge.repository}|${edge.kind}`, edge);
  const accounts = canopy.accounts?.contributors || [];
  for (const account of accounts) if (LOGIN.test(account.github || '') && !people.has(account.github.toLowerCase())) people.set(account.github.toLowerCase(), { login: account.github, avatar: '' });
  for (const [repository, text, at, url] of texts) for (const name of mentions(text)) {
    const person = people.get(name.toLowerCase());
    if (!person) continue;
    const key = `${person.login.toLowerCase()}|${repository}|tagged`, edge = byKey.get(key) || { person: person.login, repository, kind: 'tagged', count: 0, last: '', url: '' };
    edge.count += 1;
    if (String(at || '') >= edge.last) { edge.last = String(at || ''); edge.url = url; }
    if (!byKey.has(key)) { byKey.set(key, edge); edges.push(edge); }
  }
  const worlds = new Map(streets.map(street => [lower(street.id.split(':')[1]), street.id]));
  const contracts = contractNodes(canopy, repositories);
  const router = lower(canopy.routerAddress), settled = canopy.queue?.settled || [];
  const payroll = accounts.filter(account => LOGIN.test(account.github || '')).map(account => ({
    person: account.github, contract: router, state: settled.some(entry => [entry.contributorGithub, entry.contributor].some(value => lower(value) === lower(account.github))) ? 'settled' : 'registered' }));
  for (const entry of payroll) if (/^0x[\da-f]{40}$/.test(router)) edges.push({ person: entry.person, contract: router, kind: 'payroll', state: entry.state, count: 1, last: '', url: 'https://github.com/TheJollyLaMa/DecentCanopy/blob/main/contributor-accounts.json' });
  const creatorOf = login => {
    const account = accounts.find(item => lower(item.github) === lower(login));
    return account ? worlds.get(lower(account.walletAddress)) || '' : '';
  };
  const linked = new Set(edges.map(edge => edge.person.toLowerCase()));
  return {
    version: 1, checkedAt, windowDays: WINDOW_DAYS, source: { canopy: canopy.commit || '' },
    people: [...people.values()].filter(person => linked.has(person.login.toLowerCase()))
      .map(person => ({ ...person, creator: creatorOf(person.login) })).sort((a, b) => a.login.localeCompare(b.login)),
    edges: edges.map(({ person, repository, contract, kind, state, count, last, url }) => ({ person, ...(repository ? { repository } : { contract }), kind, ...(state ? { state } : {}), count, last, url }))
      .sort((a, b) => a.person.localeCompare(b.person) || String(a.repository || a.contract).localeCompare(String(b.repository || b.contract)) || a.kind.localeCompare(b.kind)),
    repositories: summaries.sort((a, b) => a.repository.localeCompare(b.repository)),
    contracts
  };
}

export function isConnectionsFeed(feed) {
  return feed?.version === 1 && Number.isFinite(Date.parse(feed.checkedAt)) && Array.isArray(feed.people)
    && Array.isArray(feed.edges) && Array.isArray(feed.repositories) && Array.isArray(feed.contracts)
    && feed.edges.every(edge => PEOPLE_KINDS[edge.kind] && typeof edge.person === 'string');
}

// The hourly feed as planning cards, so the board shows today's issues instead of an old export.
export function liveBoardItems(feed, repositories) {
  if (!isConnectionsFeed(feed)) return [];
  const allowed = new Set(repositories.map(lower)), items = [];
  for (const summary of feed.repositories) {
    if (summary.state !== 'available' || !allowed.has(lower(summary.repository))) continue;
    const add = (entry, Status, Kind) => items.push({
      id: `live:${summary.repository}#${entry.number}`, title: entry.title, url: entry.url, type: Kind === 'Issue' ? 'issue' : 'PR',
      repository: summary.repository, live: true, body: '',
      fields: { Status, Kind, Workstream: summary.repository.split('/')[1], Start: String(entry.createdAt || '').slice(0, 10), Target: '',
        ...(entry.labels?.length ? { Labels: entry.labels } : {}), ...(entry.assignees?.length ? { Assignees: entry.assignees } : {}) }
    });
    for (const entry of summary.open) add(entry, entry.assignees?.length ? 'In Progress' : 'Todo', 'Issue');
    for (const entry of summary.building) add(entry, 'In Progress', 'Pull request');
    for (const entry of summary.merged) add(entry, 'Done', 'Pull request');
    for (const entry of summary.closed) add(entry, 'Done', 'Issue');
  }
  return items;
}
export const STALE_DAYS = 14;
export function snapshotIsStale(project, now = Date.now()) {
  const at = Date.parse(project?.exportedAt);
  return !Number.isFinite(at) || now - at > STALE_DAYS * 86400000;
}
// Execution views (board, flight) use live issues; reference views keep the reviewed Project export.
// One repository's live work from the feed, or null when it is unknown or not public.
export function repositoryWork(feed, repository) {
  if (!isConnectionsFeed(feed) || !repository) return null;
  const summary = feed.repositories.find(entry => lower(entry.repository) === lower(repository));
  return summary?.state === 'available' ? summary : null;
}
export function workCounts(work) {
  if (!work) return '';
  const { open, building, merged } = work.counts;
  return [open && `📋 ${open}`, building && `🔨 ${building}`, merged && `✅ ${merged}`].filter(Boolean).join(' ');
}
// The board shows live GitHub state once the Project export goes stale. The highway keeps the export's
// plan cards and finished work, which shape its buildings, but drops stale open issues for live ones.
export function boardItems(project, feed, repositories, tab, now = Date.now()) {
  const snapshot = project?.items || [];
  if (!['board', 'flight'].includes(tab)) return snapshot;
  const live = liveBoardItems(feed, repositories);
  if (!live.length) return snapshot;
  const stale = snapshotIsStale(project, now);
  if (stale && tab === 'board') return live;
  const urls = new Set(live.map(item => item.url)), tracked = item => item.type !== 'draft';
  return [...snapshot.filter(item => !(tracked(item) && (urls.has(item.url) || stale && item.fields?.Status !== 'Done'))), ...live];
}
