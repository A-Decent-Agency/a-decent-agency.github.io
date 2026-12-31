// Points DNSLink TXT `_dnslink.decentagency.space` at the pinned City CID through the Cloudflare API v4.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CID_V1 } from './pin-site.mjs';

const API = 'https://api.cloudflare.com/client/v4';
export const DNSLINK_NAME = '_dnslink.decentagency.space';
export const DNSLINK_TTL = 300;

export function dnslinkValue(cid) {
  if (!CID_V1.test(cid || '')) throw new Error('DNSLink needs a CIDv1 from ipfs-site.json.');
  return `dnslink=/ipfs/${cid}`;
}

// Cloudflare may return TXT content wrapped in quotes.
const unquote = content => String(content ?? '').replace(/^"([^"]*)"$/, '$1');

export function planDnslink(records, value, ttl = DNSLINK_TTL) {
  const rows = (records || []).filter(row => row?.type === 'TXT');
  if (!rows.length) return { action: 'create', extras: 0 };
  const current = rows.find(row => unquote(row.content) === value)
    || rows.find(row => unquote(row.content).startsWith('dnslink=')) || rows[0];
  const extras = rows.length - 1;
  if (unquote(current.content) === value && current.ttl === ttl) return { action: 'none', id: current.id, extras };
  return { action: 'update', id: current.id, extras };
}

// The token only travels in the Authorization header; errors carry Cloudflare's codes and messages, never the token.
async function cloudflare(route, { token, method = 'GET', body, fetchImpl }) {
  const response = await fetchImpl(`${API}${route}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(30000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    const reason = (data.errors || []).map(error => `${error.code}: ${error.message}`).join('; ') || `HTTP ${response.status}`;
    throw new Error(`Cloudflare DNS ${method} failed (${reason}). The token needs Zone > DNS > Edit for decentagency.space.`);
  }
  return data.result;
}

export async function publishDnslink({ cid, token, zoneId, name = DNSLINK_NAME, fetchImpl = fetch }) {
  const value = dnslinkValue(cid);
  const zone = `/zones/${encodeURIComponent(zoneId)}/dns_records`;
  const records = await cloudflare(`${zone}?type=TXT&name=${encodeURIComponent(name)}&per_page=100`, { token, fetchImpl });
  const plan = planDnslink(records, value);
  const record = { type: 'TXT', name, content: value, ttl: DNSLINK_TTL };
  if (plan.action === 'update') await cloudflare(`${zone}/${encodeURIComponent(plan.id)}`, { token, method: 'PUT', body: record, fetchImpl });
  if (plan.action === 'create') await cloudflare(zone, { token, method: 'POST', body: record, fetchImpl });
  return { ...plan, name, value };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const token = process.env.CLOUDFLARE_API_TOKEN;
  const zoneId = process.env.CLOUDFLARE_ZONE_ID;
  if (!token || !zoneId) {
    console.log('::notice::CLOUDFLARE_API_TOKEN and CLOUDFLARE_ZONE_ID are required for DNSLink; skipping.');
  } else {
    const manifest = JSON.parse(readFileSync(new URL('../ipfs-site.json', import.meta.url), 'utf8'));
    publishDnslink({ cid: manifest.cid, token, zoneId }).then(result => {
      const verb = { none: 'already', update: 'updated', create: 'created' }[result.action];
      console.log(`DNSLink ${verb}: ${result.name} TXT ${result.value} (TTL ${DNSLINK_TTL})`);
      if (result.extras) console.log(`::warning::${result.extras} other TXT record(s) exist at ${result.name}; DNSLink resolvers may pick any. Remove the extras in Cloudflare.`);
    }).catch(error => {
      console.error(`[dnslink] ${error.message}`);
      process.exitCode = 1;
    });
  }
}
