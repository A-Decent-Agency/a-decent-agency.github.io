// The landing page's planning board: newest public work across every repository, from the hourly feed.
import { escapeHTML as esc, safeURL } from './markdown.js';
import { isConnectionsFeed } from './city-connections.js';

export const LANES = [
  ['building', '🔨', 'Building now', 'updatedAt'],
  ['open', '📋', 'Open plans', 'updatedAt'],
  ['merged', '✅', 'Just merged', 'mergedAt']
];

export function liveWork(feed, limit = 6) {
  const lanes = Object.fromEntries(LANES.map(([lane]) => [lane, []])), totals = { building: 0, open: 0, merged: 0 };
  if (!isConnectionsFeed(feed)) return { lanes, totals, repositories: 0 };
  const available = feed.repositories.filter(entry => entry.state === 'available');
  for (const entry of available) for (const [lane] of LANES) {
    totals[lane] += entry.counts[lane];
    lanes[lane].push(...entry[lane].map(item => ({ ...item, repository: entry.repository })));
  }
  for (const [lane, , , key] of LANES) lanes[lane] = lanes[lane].sort((a, b) => String(b[key]).localeCompare(String(a[key]))).slice(0, limit);
  return { lanes, totals, repositories: available.length };
}

export function renderLiveBoard(feed) {
  const { lanes, totals } = liveWork(feed);
  return LANES.map(([lane, icon, title, key]) => `<section class="live-lane" data-lane="${lane}">
    <h3><span aria-hidden="true">${icon}</span> ${title} <small>${totals[lane]}</small></h3>
    ${lanes[lane].length ? `<ul>${lanes[lane].map(item => {
      const url = safeURL(item.url);
      return `<li><a class="live-card" ${url ? `href="${esc(url)}" target="_blank" rel="noopener noreferrer"` : ''}>
        <span class="live-repo">${esc(item.repository.split('/')[1])} #${Number(item.number)}</span>
        <b>${esc(item.title)}</b>
        <small>${esc([item.by, String(item[key] || '').slice(0, 10)].filter(Boolean).join(' · '))}</small></a></li>`;
    }).join('')}</ul>` : '<p class="live-empty">Nothing here right now.</p>'}
  </section>`).join('');
}
