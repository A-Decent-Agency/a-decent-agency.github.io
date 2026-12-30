import test from 'node:test';
import assert from 'node:assert/strict';
import { boardItems, buildConnections, contractNodes, isConnectionsFeed, mentions } from '../js/city-connections.js';
import { collectConnections } from '../scripts/sync-city-connections.mjs';
import { liveWork, renderLiveBoard } from '../js/live-board.js';

const human = login => ({ login, type: 'User', avatar_url: `https://avatars.example/${login}` });
const repository = 'TheJollyLaMa/DecentCanopy';
const read = {
  repository,
  contributors: [human('TheJollyLaMa'), { login: 'dependabot[bot]', type: 'Bot' }],
  issues: [
    { number: 1, title: 'Merged by an agent', html_url: 'u1', state: 'closed', user: { login: 'Copilot', type: 'Bot' }, assignees: [human('withinthevacuum'), { login: 'Copilot', type: 'Bot' }],
      pull_request: { merged_at: '2026-12-20T00:00:00Z' }, created_at: '2026-12-19T00:00:00Z', updated_at: '2026-12-20T00:00:00Z' },
    { number: 2, title: 'Open idea', html_url: 'u2', state: 'open', user: human('bertux'), assignees: [], body: 'cc @TheJollyLaMa, styles use @media and @nobody',
      created_at: '2026-12-21T00:00:00Z', updated_at: '2026-12-22T00:00:00Z' }
  ],
  comments: [{ user: human('bertux'), body: '@withinthevacuum what do you think?', html_url: 'c1', created_at: '2026-12-23T00:00:00Z' },
    { user: human('passerby'), body: 'nice', html_url: 'c2', created_at: '2026-12-24T00:00:00Z' }]
};

test('people lines credit humans, never bots or stray @words', () => {
  assert.deepEqual(mentions('hi @a-b, mail x@y.z and `@media`'), ['a-b']);
  const feed = buildConnections({ checkedAt: '2026-12-30T00:00:00Z', reads: [read], repositories: [repository] });
  const lines = feed.edges.map(edge => `${edge.person}:${edge.kind}`);
  assert.deepEqual(lines.sort(), ['TheJollyLaMa:collaborator', 'TheJollyLaMa:tagged', 'bertux:discussed', 'withinthevacuum:integrated', 'withinthevacuum:tagged'].sort());
  assert.ok(isConnectionsFeed(feed));
  assert.equal(feed.repositories[0].open[0].title, 'Open idea');
  assert.equal(feed.repositories[0].merged[0].url, 'u1');
});

test('a copied repository credits only commits made since it was copied, never the original authors', async () => {
  const calls = [], commit = (login, date) => ({ author: human(login), commit: { author: { date } } });
  const created = '2026-10-01T00:00:00Z', parent = name => ({ full_name: `up/${name}`, default_branch: 'main' });
  const routes = {
    'repos/me/fork': { private: false, fork: true, created_at: created, default_branch: 'main', parent: parent('fork') },
    'repos/me/fork/compare/up:main...me:main': { commits: [commit('me', '2026-12-01T00:00:00Z'), { author: null, commit: {} }] },
    'repos/me/lost': { private: false, fork: true, created_at: created, default_branch: 'main', parent: parent('lost') },
    [`repos/me/lost/commits?since=${created}&per_page=100`]: [commit('me', '2026-11-01T00:00:00Z'), commit('helper', '2026-11-02T00:00:00Z')],
    'repos/me/import': { private: false, fork: false, created_at: created, default_branch: 'main' },
    [`repos/me/import/commits?until=${created}&per_page=100`]: [commit('upstream-author', '2024-01-01T00:00:00Z')],
    [`repos/me/import/commits?since=${created}&per_page=100`]: [commit('me', '2026-12-05T00:00:00Z')],
    'repos/me/local': { private: false, fork: false, created_at: created, default_branch: 'main' },
    [`repos/me/local/commits?until=${created}&per_page=100`]: [commit('me', '2026-09-01T00:00:00Z')],
    'repos/me/local/contributors?per_page=30': [human('me'), human('friend')]
  };
  const fetcher = async url => {
    calls.push(url);
    const path = url.replace('https://api.github.com/', '');
    const body = path in routes ? routes[path] : path.includes('/contributors') ? [human('upstream-author')]
      : url.includes('raw.githubusercontent') || path.includes('/compare/') ? null : [];
    return { ok: body !== null, status: body === null ? 404 : 200, json: async () => body };
  };
  const feed = await collectConnections({ fetcher, repositories: ['me/fork', 'me/lost', 'me/import', 'me/local'], now: Date.parse('2026-12-30T00:00:00Z') });
  assert.deepEqual(feed.edges.map(edge => `${edge.repository} ${edge.person} ${edge.last}`).sort(), [
    'me/fork me 2026-12-01T00:00:00Z', 'me/import me 2026-12-05T00:00:00Z', 'me/local friend ', 'me/local me ',
    'me/lost helper 2026-11-02T00:00:00Z', 'me/lost me 2026-11-01T00:00:00Z']);
  assert.deepEqual(calls.filter(url => url.includes('/contributors')), ['https://api.github.com/repos/me/local/contributors?per_page=30']);
});

test('contracts join the worlds that use them and skip retired history', () => {
  const inventory = { projects: [{ id: 'canopy', repo: 'thejollylama/decentcanopy' }, { id: 'market', repo: 'thejollylama/decentmarket' }, { id: 'gone', repo: 'someone/else' }],
    links: [{ project: 'canopy', address: '0x77A4D39E1926DB9870DE6172AB8079C2CFA68946', kind: 'use', name: 'Listings' },
      { project: 'market', address: '0x77a4d39e1926db9870de6172ab8079c2cfa68946', kind: 'deployment', name: 'Listings' },
      { project: 'market', address: '0x1111111111111111111111111111111111111111', kind: 'historical', name: 'Old' },
      { project: 'gone', address: '0x2222222222222222222222222222222222222222', kind: 'use', name: 'Elsewhere' }] };
  const names = { current: { 'seller-listings.decentmarket': '0x77a4d39e1926db9870de6172ab8079c2cfa68946' } };
  const nodes = contractNodes({ inventory, names, routerAddress: '0x8ecca903e2a6Daa8CCbB933700e4F2C58C44A4B5' }, [repository, 'TheJollyLaMa/DecentMarket']);
  assert.deepEqual(nodes.map(node => [node.name, node.links.map(link => link.repository)]), [
    ['seller-listings.decentmarket', [repository, 'TheJollyLaMa/DecentMarket']], ['payroll settlements router', []]]);
});

test('payroll registrations link a GitHub login to its creator world', () => {
  const feed = buildConnections({ checkedAt: '2026-12-30T00:00:00Z', reads: [read], repositories: [repository],
    streets: [{ id: 'decent-creator:0x405bb3cdf23833bb27bad6629b7cd4f01688235f' }],
    canopy: { routerAddress: '0x8ecca903e2a6daa8ccbb933700e4f2c58c44a4b5', queue: { settled: [] },
      accounts: { contributors: [{ github: 'withinthevacuum', walletAddress: '0x405Bb3Cdf23833bb27BAD6629b7cd4f01688235f' }] } } });
  assert.equal(feed.people.find(person => person.login === 'withinthevacuum').creator, 'decent-creator:0x405bb3cdf23833bb27bad6629b7cd4f01688235f');
  assert.deepEqual(feed.edges.filter(edge => edge.kind === 'payroll').map(edge => [edge.person, edge.state]), [['withinthevacuum', 'registered']]);
});

test('execution views show live issues once the Project export goes stale', () => {
  const feed = buildConnections({ checkedAt: '2026-12-30T00:00:00Z', reads: [read, { ...read, repository: 'bertux/good-names' }], repositories: [repository] });
  const old = { exportedAt: '2026-11-06T00:00:00Z', items: [{ id: 'draft', type: 'draft', title: 'Old plan', fields: { Kind: 'Milestone', Status: 'Todo' } }] };
  const now = Date.parse('2026-12-30T00:00:00Z');
  const board = boardItems(old, feed, [repository], 'board', now);
  assert.deepEqual(board.map(item => [item.title, item.fields.Status]), [['Open idea', 'Todo'], ['Merged by an agent', 'Done']]);
  assert.equal(boardItems(old, feed, [repository], 'roadmap', now), old.items);
  const exported = [{ id: 'x', type: 'issue', url: 'u2', title: 'Exported copy', fields: { Status: 'Todo' } },
    { id: 'y', type: 'issue', url: 'u8', title: 'Shipped', fields: { Status: 'Done' } }, { id: 'z', type: 'PR', url: 'u9', title: 'Stale open PR', fields: { Status: 'In Progress' } }];
  const staleFlight = boardItems({ ...old, items: [...old.items, ...exported] }, feed, [repository], 'flight', now);
  assert.deepEqual(staleFlight.map(item => item.title), ['Old plan', 'Shipped', 'Open idea', 'Merged by an agent'], 'the highway keeps plan cards and finished work');
  const fresh = { ...old, exportedAt: '2026-12-29T00:00:00Z', items: [...old.items, ...exported] };
  assert.deepEqual(boardItems(fresh, feed, [repository], 'flight', now).map(item => item.title), ['Old plan', 'Shipped', 'Stale open PR', 'Open idea', 'Merged by an agent']);
  assert.equal(boardItems(old, null, [repository], 'board', now), old.items);
});

test('the sync never publishes private repositories', async () => {
  const calls = [];
  const fetcher = async url => {
    calls.push(url);
    const body = url.endsWith('/repos/me/secret') ? { private: true } : url.includes('raw.githubusercontent') ? null : [];
    return { ok: body !== null, status: body === null ? 404 : 200, json: async () => body };
  };
  const feed = await collectConnections({ fetcher, repositories: ['me/secret'], now: Date.parse('2026-12-30T00:00:00Z') });
  assert.deepEqual(feed.repositories, [{ repository: 'me/secret', state: 'unavailable', reason: 'not public' }]);
  assert.ok(!calls.some(url => url.includes('/issues')));
});

test('the landing board shows the newest live work across available repositories only', () => {
  const item = (number, day, extra = {}) => ({ number, title: `<b>${number}</b>`, url: `https://github.com/a/b/issues/${number}`, updatedAt: `2026-12-${day}T00:00:00Z`, mergedAt: '', by: 'x', ...extra });
  const feed = { version: 1, checkedAt: '2026-12-30T00:00:00Z', people: [], edges: [], contracts: [], repositories: [
    { repository: 'a/b', state: 'available', counts: { open: 9, building: 0, merged: 1, closed: 0 }, open: [item(1, 10), item(2, 20)], building: [], merged: [item(3, 1, { mergedAt: '2026-12-29T00:00:00Z' })], closed: [] },
    { repository: 'a/private', state: 'unavailable', counts: { open: 5, building: 0, merged: 0, closed: 0 }, open: [item(4, 28)], building: [], merged: [], closed: [] }
  ] };
  const { lanes, totals } = liveWork(feed);
  assert.deepEqual(lanes.open.map(entry => entry.number), [2, 1]);
  assert.deepEqual(totals, { building: 0, open: 9, merged: 1 });
  const html = renderLiveBoard(feed);
  assert.match(html, /Nothing here right now/);
  assert.doesNotMatch(html, /<b>1<\/b>/);
});
