// Hourly: who collaborates, gets tagged, ships merged work or joins payroll, per public repository,
// plus the latest issues for the live planning board and Canopy's Base contracts for the City.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { REPOSITORIES } from '../js/progress-feed.js';
import { WINDOW_DAYS, buildConnections, isBot } from '../js/city-connections.js';

const DESTINATION = new URL('../data/city-connections.json', import.meta.url);
const RAW = 'https://raw.githubusercontent.com/TheJollyLaMa/DecentCanopy';

export async function collectConnections({ token, fetcher = fetch, now = Date.now(), repositories, streets = [], canopyCommit = 'main' }) {
  const headers = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  const since = new Date(now - WINDOW_DAYS * 86400000).toISOString();
  async function api(path) {
    const response = await fetcher(`https://api.github.com/${path}`, { headers, signal: AbortSignal.timeout(20000) });
    if (response.status === 204) return [];
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }
  async function raw(file) {
    try {
      const response = await fetcher(`${RAW}/${canopyCommit}/${file}`, { signal: AbortSignal.timeout(20000) });
      return response.ok ? await response.json() : null;
    } catch { return null; }
  }
  // A copy credits only commits made after it was copied. It is a copy when GitHub calls it a fork, or when
  // history from before it was created here was written by someone other than its owner (an imported repository).
  // Returns null for original repositories, which keep their full contributor list.
  async function copyCommits(repository, info) {
    const owner = repository.split('/')[0].toLowerCase(), author = commit => ({ ...commit.author, at: commit.commit?.author?.date || '' });
    if (!info.fork) {
      let before = [];
      try { before = await api(`repos/${repository}/commits?until=${info.created_at}&per_page=100`); } catch { /* empty repository */ }
      if (!before.some(commit => !isBot(commit.author) && commit.author.login.toLowerCase() !== owner)) return null;
    }
    let commits;
    try {
      const parent = info.parent;
      if (!info.fork || !parent?.full_name) throw new Error('no parent');
      commits = (await api(`repos/${repository}/compare/${parent.full_name.split('/')[0]}:${parent.default_branch}...${owner}:${info.default_branch}`)).commits;
      if (!Array.isArray(commits)) throw new Error('no comparison');
    } catch { commits = await api(`repos/${repository}/commits?since=${info.created_at}&per_page=100`); }
    return commits.filter(commit => commit.author).map(author);
  }
  let discussions = {};
  if (token) try {
    const query = `query { ${repositories.map((repository, index) => {
      const [owner, name] = repository.split('/');
      return `r${index}: repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) { discussions(first: 15, orderBy: {field: UPDATED_AT, direction: DESC}) { nodes { url updatedAt body author { login avatarUrl } comments(first: 15) { nodes { body author { login avatarUrl } } } } } }`;
    }).join(' ')} }`;
    const response = await fetcher('https://api.github.com/graphql', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ query }), signal: AbortSignal.timeout(30000) });
    if (response.ok) discussions = (await response.json()).data || {};
  } catch { /* discussions are optional; issues and commits still count */ }
  const reads = [];
  for (const [index, repository] of repositories.entries()) {
    try {
      // A maintainer's token can see private work; only public repositories are ever published.
      const info = await api(`repos/${repository}`);
      if (info.private !== false) throw new Error('not public');
      const copied = await copyCommits(repository, info);
      const [issues, comments, contributors] = await Promise.all([
        api(`repos/${repository}/issues?state=all&sort=updated&direction=desc&per_page=100&since=${since}`),
        api(`repos/${repository}/issues/comments?sort=updated&direction=desc&per_page=100&since=${since}`),
        copied ?? api(`repos/${repository}/contributors?per_page=30`)
      ]);
      reads.push({ repository, issues, comments, contributors, discussions: (discussions[`r${index}`]?.discussions?.nodes || []).filter(topic => topic.updatedAt >= since) });
    } catch (error) { reads.push({ repository, error: error.message }); }
  }
  const [inventory, names, accounts, queue, assets] = await Promise.all([
    raw('data/base-ledger-inventory.json'), raw('data/agency-contract-names.json'), raw('contributor-accounts.json'), raw('payroll-queue.json'), raw('payroll-assets.json')]);
  return buildConnections({ checkedAt: new Date(now).toISOString(), reads, repositories, streets,
    canopy: { commit: canopyCommit, inventory: inventory?.inventory || inventory, names: names || {}, accounts, queue, routerAddress: assets?.routerAddress } });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const city = JSON.parse(await readFile(new URL('../data/canopy-city.json', import.meta.url), 'utf8'));
  const creatorRepositories = city.streets.flatMap(street => street.projects.map(project => project.repository)).filter(repository => /^[\w.-]+\/[\w.-]+$/.test(repository || ''));
  const repositories = [...new Map([...REPOSITORIES, ...creatorRepositories].map(repository => [repository.toLowerCase(), repository])).values()];
  const feed = await collectConnections({ token: process.env.GITHUB_TOKEN, repositories, streets: city.streets, canopyCommit: city.canopy || 'main' });
  const available = feed.repositories.filter(entry => entry.state === 'available').length;
  if (!available) { console.error('City connections: no repository could be read; keeping the previous feed.'); process.exit(1); }
  let previous = null;
  try { previous = JSON.parse(await readFile(DESTINATION, 'utf8')); } catch { /* first run */ }
  const comparable = ({ checkedAt, ...rest }) => JSON.stringify(rest);
  if (previous && comparable(previous) === comparable(feed)) console.log('City connections unchanged.');
  else {
    await writeFile(DESTINATION, `${JSON.stringify(feed, null, 1)}\n`);
    console.log(`City connections: ${feed.people.length} people, ${feed.edges.length} lines, ${feed.contracts.length} contracts, ${available}/${repositories.length} repositories.`);
  }
}
