// Creator Supporter editions in Decent City: read live on Base for each world and bought in one press.
// The checkout adapts DecentCanopy scripts/creator-sale-checkout.mjs (Apache-2.0); see vendor/market/NOTICE.
import { BASE_CHAIN, ensureBase } from './supporter-checkout.js';

// Canopy's creator collection, minter sidecar and seller listings on Base.
export const CREATOR_SALE = Object.freeze({ chainId: 8453,
  collectionAddress: '0xe63EC9f8228720bAAC2fD528C0A6d06B3Dc5439B',
  minterAddress: '0x3E62Ef3E204799fFD658B37b32Ff8A359c0AF4aD',
  listingsAddress: '0x77a4D39E1926dB9870De6172aB8079c2CfA68946' });

const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.toLowerCase() === b.toLowerCase();
const KEY = /^[a-zA-Z0-9_-]{1,50}$/;

export function creatorWallet(street) {
  return /^decent-creator:(0x[\da-fA-F]{40})$/.exec(street?.id ?? '')?.[1].toLowerCase() ?? '';
}
export function amount(units, decimals) {
  const value = BigInt(units), scale = 10n ** BigInt(decimals);
  const part = (value % scale).toString().padStart(decimals, '0').replace(/0+$/, '');
  return part ? `${value / scale}.${part}` : `${value / scale}`;
}
function units(text, decimals) {
  const [whole, part = ''] = String(text).split('.');
  if (!/^\d+$/.test(whole) || !/^\d*$/.test(part) || part.length > decimals) return -1n;
  return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(part.padEnd(decimals, '0') || '0');
}

// Each project shows its creator's newest primary offer that still has editions.
export function worldOffers(rows) {
  const offers = new Map();
  for (const row of rows) {
    if (BigInt(row.quantity) < 1n) continue;
    const best = offers.get(row.projectKey);
    if (!best || BigInt(row.listingId) > BigInt(best.listingId)) offers.set(row.projectKey, row);
  }
  for (const row of offers.values()) row.price = `${amount(row.priceUnits, row.decimals)} ${row.symbol}`;
  return offers;
}

// The wallet's quote must be this exact creator offer: same edition, seller, asset and price for one copy.
export function matchesOffer(offer, quote, creator) {
  return quote.listingId === offer.listingId && quote.tokenId === offer.tokenId && quote.projectKey === offer.projectKey &&
    same(quote.seller, creator) && same(quote.payToken, offer.payToken) && quote.symbol === offer.symbol &&
    quote.decimals === offer.decimals && quote.quantity === '1' && quote.priceUnits === offer.priceUnits &&
    units(quote.total, quote.decimals) === BigInt(offer.priceUnits);
}

const http = uri => typeof uri !== 'string' ? '' : uri.startsWith('ipfs://')
  ? `https://gateway.pinata.cloud/ipfs/${uri.slice(7).replace(/^ipfs\//, '')}`
  : /^https:\/\//.test(uri) ? uri.replace(/^https:\/\/ipfs\.io\/ipfs\//, 'https://gateway.pinata.cloud/ipfs/') : '';
async function artwork(uri, tokenId) {
  const url = http(uri?.replace('{id}', BigInt(tokenId).toString(16).padStart(64, '0')));
  if (!url) return '';
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) return '';
  return http((await response.json())?.image);
}

let runtime;
const chain = () => runtime ??= Promise.all([import('ethers'), import('../vendor/market/supporter-listings.mjs')])
  .then(([{ ethers }, market]) => ({ ethers, market }))
  .catch(error => { runtime = null; throw error; });
const reads = new Map();
// Stock and price are read from Base when a world is visited; nothing here is a stored promise.
export function readWorld(street, { fresh = false } = {}) {
  const wallet = creatorWallet(street), keys = [...new Set(street.projects.map(project => project.key).filter(key => KEY.test(key ?? '')))];
  if (!wallet || !keys.length) return Promise.resolve(new Map());
  if (fresh) reads.delete(street.id);
  if (!reads.has(street.id)) reads.set(street.id, (async () => {
    const { ethers, market } = await chain();
    const provider = new ethers.JsonRpcProvider(BASE_CHAIN.rpcUrls[0], 8453, { staticNetwork: true, batchMaxCount: 1 });
    try {
      const offers = worldOffers(await market.readCreatorListings(CREATOR_SALE, wallet, keys, { ethers, provider, includeArtURI: true }));
      await Promise.all([...offers.values()].map(async row => { row.image = await artwork(row.metadataURI, row.tokenId).catch(() => ''); }));
      return offers;
    } finally { provider.destroy(); }
  })().catch(error => { reads.delete(street.id); throw error; }));
  return reads.get(street.id);
}

export function mountCreatorCheckout({ dialog, session, notify, onBought = () => {} }) {
  const find = selector => dialog.querySelector(selector);
  const status = find('[data-status]'), close = find('.dialog-close'), again = find('[data-again]'), receipt = find('[data-receipt]');
  const recovery = find('[data-recovery]'), hashInput = recovery.querySelector('input'), steps = [...dialog.querySelectorAll('.buy-steps li')];
  const art = find('[data-art]');
  let busy = false, current = null;
  art.addEventListener('error', () => { art.hidden = true; });
  dialog.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
  function stage(index, text, error = false) {
    steps.forEach((step, i) => {
      step.classList.toggle('done', i < index);
      if (i === index) step.setAttribute('aria-current', 'step'); else step.removeAttribute('aria-current');
    });
    status.textContent = text;
    status.setAttribute('role', error ? 'alert' : 'status');
  }
  function link(hash, text) {
    const anchor = document.createElement('a');
    anchor.href = `https://basescan.org/tx/${hash}`; anchor.target = '_blank'; anchor.rel = 'noopener noreferrer';
    anchor.textContent = text;
    return anchor;
  }
  function finish(result, { place, offer, street }) {
    if (result.completed === 'purchase') {
      const paid = `${amount(result.totalPaid, offer.decimals)} ${offer.symbol}`;
      stage(steps.length, `✓ Supporter #${offer.tokenId} is yours. Paid ${paid} on Base · block ${result.blockNumber}.`);
      receipt.replaceChildren(link(result.hash, 'BaseScan receipt ↗'));
      notify(`◇ Thank you! You now support ${place.name} · Supporter #${offer.tokenId}.`);
      onBought(street);
      return;
    }
    again.hidden = false;
    if (result.pending) { stage(3, 'Waiting for two Base confirmations. Press check again in a moment.'); again.textContent = '↻ Check again'; }
    else if (result.reverted) stage(2, 'The transaction reverted on Base. No purchase completed and nothing was paid.', true);
    else stage(0, 'No purchase was sent.');
  }
  async function run(manualHash) {
    const { place, offer, street } = current, creator = creatorWallet(street);
    let provider;
    busy = true; close.disabled = true; again.hidden = true; recovery.hidden = true; receipt.replaceChildren();
    try {
      stage(0, 'Connecting your wallet…');
      if (!session.snapshot().address) await session.connect();
      const connected = session.snapshot(), raw = connected.rawProvider, buyer = connected.address;
      if (!buyer || !raw) throw new Error('Connect a wallet with the DecentHead button, then press Support again.');
      stage(0, 'Checking that your wallet is on Base…');
      await ensureBase(raw);
      if (!navigator.locks) throw new Error('This browser cannot guard a purchase across tabs. Please use a current browser.');
      const [{ ethers }, { SupporterPurchase }] = await Promise.all([import('ethers'), import('../vendor/market/supporter-purchase.mjs')]);
      provider = new ethers.BrowserProvider(raw, 'any', { cacheTimeout: -1 });
      const signer = await provider.getSigner(buyer);
      const check = async () => {
        const [accounts, chainId] = await Promise.all([raw.request({ method: 'eth_accounts' }), raw.request({ method: 'eth_chainId' })]);
        const now = session.snapshot();
        if (!dialog.open || now.rawProvider !== raw || !same(now.address, buyer) || !same(accounts[0], buyer) || BigInt(chainId) !== 8453n) {
          throw new Error('Wallet or network changed. Press Support again to review on Base.');
        }
      };
      const client = new SupporterPurchase({ config: CREATOR_SALE, creator, projectKey: offer.projectKey, listingId: offer.listingId, quantity: '1' }, {
        provider, storage: localStorage, getWallet: async () => ({ address: buyer, signer, check }),
        confirm: quote => {
          if (!matchesOffer(offer, quote, creator)) throw new Error('This edition, its price or its seller changed. Close and press Support again.');
          return true;
        },
      });
      const progress = (step, phase) => {
        if (step === 'approve') stage(1, phase === 'wallet' ? `Approve exactly ${offer.price} in your wallet.` : 'Waiting for Base to confirm the approval…');
        else stage(phase === 'wallet' ? 2 : 3, phase === 'wallet' ? 'Confirm the purchase in your wallet.' : 'Purchase sent. Verifying the Base receipt…');
      };
      const lock = `supporter-purchase:${CREATOR_SALE.listingsAddress.toLowerCase()}:${buyer.toLowerCase()}:${offer.listingId}`;
      await navigator.locks.request(lock, { ifAvailable: true }, async held => {
        if (!held) throw new Error('Another tab is already buying this edition.');
        const saved = client.read({ address: buyer }).session;
        if (saved?.pending) {
          // An earlier wallet request must be settled before anything new is sent.
          const hash = manualHash || saved.pending.hash;
          if (!hash) {
            recovery.hidden = false;
            stage(3, 'An earlier request from this wallet has no saved transaction. Paste its hash from your wallet activity to verify it; nothing new will be sent.', true);
            return;
          }
          stage(3, 'Verifying your earlier transaction on Base…');
          finish(await client.reconcile(hash), current);
          return;
        }
        stage(0, 'Checking the edition, price and stock on Base…');
        let result = await client.execute({ progress });
        if (result.completed === 'approve') {
          stage(2, 'Approval confirmed. Rechecking your purchase…');
          result = await client.execute({ purchaseOnly: true, progress });
        }
        finish(result, current);
      });
    } catch (error) {
      console.error('[Decent City Supporter]', error);
      const declined = error.code === 'ACTION_REJECTED' || error.code === 4001 || error.info?.error?.code === 4001;
      stage(0, declined ? 'Request declined in your wallet. Nothing was purchased.' : error.shortMessage || error.message, !declined);
      again.textContent = '◇ Try again';
      again.hidden = false;
    } finally {
      busy = false; close.disabled = false;
      provider?.destroy();
    }
  }
  again.onclick = () => current && !busy && run();
  recovery.querySelector('button').onclick = () => {
    const hash = hashInput.value.trim();
    if (!/^0x[\da-fA-F]{64}$/.test(hash)) { stage(3, 'Paste the full 0x… transaction hash.', true); return; }
    if (current && !busy) run(hash);
  };
  return {
    // One press: show what is being bought and start the wallet steps straight away.
    buy(selection) {
      if (busy) { notify('A Supporter purchase is already waiting on your wallet or Base.'); return; }
      current = selection;
      const { place, offer } = selection;
      find('[data-title]').textContent = `${place.name} · Supporter #${offer.tokenId}`;
      find('[data-summary]').textContent = `1 edition · ${offer.price} + Base gas · ${offer.quantity} left · sold by ${place.street.name}`;
      art.hidden = !offer.image;
      if (offer.image) { art.src = offer.image; art.alt = `${place.name} Supporter #${offer.tokenId} artwork`; }
      hashInput.value = '';
      if (!dialog.open) dialog.showModal();
      run();
    },
  };
}
