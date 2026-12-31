import test from 'node:test';
import assert from 'node:assert/strict';
import { nextRecent } from '../scripts/pin-site.mjs';
import { dnslinkValue, planDnslink, publishDnslink } from '../scripts/dnslink.mjs';

const cid = letter => `bafybei${letter.repeat(52)}`;
const CID = cid('q');
const VALUE = `dnslink=/ipfs/${CID}`;

test('older City versions are released only when Canopy does not protect them', () => {
  const previous = { recent: ['b', 'c', 'd', 'e'].map(n => ({ cid: cid(n) })) };
  const { keep, drop } = nextRecent(previous, { cid: cid('a') }, new Set([cid('e')]));
  assert.deepEqual(keep.map(row => row.cid), ['a', 'b', 'c', 'e'].map(cid));
  assert.deepEqual(drop.map(row => row.cid), [cid('d')]);
  const unknown = nextRecent(previous, { cid: cid('a') }, null);
  assert.equal(unknown.drop.length, 0);
  assert.equal(unknown.keep.length, 5);
});

test('DNSLink values need a CIDv1', () => {
  assert.equal(dnslinkValue(CID), VALUE);
  assert.throws(() => dnslinkValue('QmLegacyV0Hash'), /CIDv1/);
});

test('DNSLink creates, updates or leaves the TXT record', () => {
  assert.deepEqual(planDnslink([], VALUE), { action: 'create', extras: 0 });
  assert.deepEqual(planDnslink([{ id: 'r1', type: 'TXT', content: 'dnslink=/ipfs/old', ttl: 1 }], VALUE), { action: 'update', id: 'r1', extras: 0 });
  assert.deepEqual(planDnslink([{ id: 'r1', type: 'TXT', content: `"${VALUE}"`, ttl: 300 }], VALUE), { action: 'none', id: 'r1', extras: 0 });
  assert.equal(planDnslink([{ id: 'r1', type: 'TXT', content: VALUE, ttl: 3600 }], VALUE).action, 'update');
  assert.deepEqual(planDnslink([{ id: 'x', type: 'TXT', content: 'other' }, { id: 'r2', type: 'TXT', content: 'dnslink=/ipfs/old' }], VALUE),
    { action: 'update', id: 'r2', extras: 1 });
});

test('DNSLink publishing lists then updates through Cloudflare without leaking the token', async () => {
  const calls = [];
  const ok = result => ({ ok: true, json: async () => ({ success: true, result }) });
  await publishDnslink({ cid: CID, token: 'cf-secret', zoneId: 'zone1', fetchImpl: async (url, init) => {
    calls.push({ url, method: init.method, body: init.body && JSON.parse(init.body), auth: init.headers.Authorization });
    return ok(init.method === 'GET' ? [{ id: 'r1', type: 'TXT', content: 'dnslink=/ipfs/old', ttl: 300 }] : {});
  } });
  assert.equal(calls[0].url, 'https://api.cloudflare.com/client/v4/zones/zone1/dns_records?type=TXT&name=_dnslink.decentagency.space&per_page=100');
  assert.equal(calls[1].method, 'PUT');
  assert.ok(calls[1].url.endsWith('/zones/zone1/dns_records/r1'));
  assert.deepEqual(calls[1].body, { type: 'TXT', name: '_dnslink.decentagency.space', content: VALUE, ttl: 300 });
  assert.ok(calls.every(call => call.auth === 'Bearer cf-secret'));
  const denied = publishDnslink({ cid: CID, token: 'cf-secret', zoneId: 'zone1', fetchImpl: async () => ({
    ok: false, status: 403, json: async () => ({ success: false, errors: [{ code: 10000, message: 'Authentication error' }] }),
  }) });
  await assert.rejects(denied, error => /10000: Authentication error/.test(error.message) && !error.message.includes('cf-secret'));
});
