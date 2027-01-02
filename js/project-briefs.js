// Compact side-panel cards: purpose, state, links and the project's Supporter slot. Details live in the ⓘ popover.
import { escapeHTML as esc } from './markdown.js';

const JOLLY = '0x807061df657a7697c04045da7d16d941861caabc';
const CANOPY_APP = 'https://thejollylama.github.io/DecentCanopy/';
const BRIEFS = [
  { repository: 'TheJollyLaMa/DecentBaskets', icon: '🧺', name: 'DecentBaskets',
    purpose: 'Pack Supporter tokens into one basket NFT and sell them as a bundle.',
    state: 'v0.1 live on Base · verified source',
    about: ['Buyers can unpack a basket into the original tokens.',
      'Resales pay a 10% royalty to the Agency. The maker’s first sale pays none.',
      'Make one in DecentCanopy: creator toolbar → neon umbrella → Baskets.'],
    links: [['▶', 'Canopy Baskets', `${CANOPY_APP}?canopy=creators&view=1&entity=decent-project:${JOLLY}:office-decent-baskets&details=1`],
      ['⌂', 'Repo', 'https://github.com/TheJollyLaMa/DecentBaskets'],
      ['⛓', 'BaseScan', 'https://basescan.org/address/0x435a9c0dB7234E31AF25cA4aDbEa86366C202E0b#code']],
    supporter: { tokenId: '91', listingId: '8', key: 'office-decent-baskets', seller: JOLLY, sellerName: 'TheJollyLaMa',
      art: `${CANOPY_APP}assets/creator-canopy/logos/decent-baskets.webp` } },
  { repository: 'TheJollyLaMa/DecentAirdrop', icon: '☂', name: 'DecentAirdrop',
    purpose: 'Send ETH or ERC-20 tokens to many wallets in one Base transaction.',
    state: 'V1 live on Base · ENS recipients',
    about: ['Add recipients by address or ENS name, then review before anything is sent.',
      'Recent work (1 Jan 2027): auto-connect, airdrop history with a daily refresh and a wider layout.',
      'Creators can also airdrop from the Canopy creator toolbar.'],
    links: [['▶', 'Open app', 'https://thejollylama.github.io/DecentAirdrop/'],
      ['⌂', 'Repo', 'https://github.com/TheJollyLaMa/DecentAirdrop'],
      ['⛓', 'BaseScan', 'https://basescan.org/address/0x64Ace0BDc76c18Fa07dbe2cDC8CAaB510FB71961#code']],
    comingSoon: 'https://github.com/TheJollyLaMa/DecentAirdrop/issues/11' },
];

export function projectBrief(project) {
  if (!project || project.entityId || typeof project.repository !== 'string') return null;
  return BRIEFS.find(brief => brief.repository.toLowerCase() === project.repository.toLowerCase()) || null;
}

const link = ([icon, label, url]) =>
  `<a class="brief-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">${icon}</span> ${esc(label)} ↗</a>`;

function supporterSlot(brief) {
  const token = brief.supporter;
  if (!token) return `<div class="support-callout brief-soon"><span class="eyebrow">◇ SUPPORTER TOKEN</span>
    <p><span aria-hidden="true">⏳</span> Coming soon. No ${esc(brief.name)} Supporter edition is on sale yet.</p>
    <a class="brief-link" href="${esc(brief.comingSoon)}" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">◎</span> Follow #${esc(brief.comingSoon.split('/').pop())} ↗</a></div>`;
  const data = `data-creator-support="${esc(token.key)}" data-creator-seller="${esc(token.seller)}" data-creator-seller-name="${esc(token.sellerName)}" data-creator-name="${esc(brief.name)}"`;
  return `<div class="support-callout"><span class="eyebrow">◇ SUPPORTER #${esc(token.tokenId)} · BASE</span>
    <button type="button" class="mint-art-buy" ${data} aria-label="View / buy ${esc(brief.name)} Supporter #${esc(token.tokenId)}"><img src="${esc(token.art)}" alt="${esc(brief.name)} Supporter #${esc(token.tokenId)} artwork" loading="lazy" referrerpolicy="no-referrer" data-mint-art></button>
    <button type="button" class="mint-buy" ${data}>◇ Support ${esc(brief.name)} on Base</button>
    <small>Listing #${esc(token.listingId)} · price and stock are read live on Base before you buy. Supports the builders; not equity or yield.</small></div>`;
}

export function renderProjectBrief(site) {
  const brief = projectBrief(site?.project);
  if (!brief) return '';
  const id = `brief-about-${brief.name.toLowerCase()}`;
  return `<section class="campus-art-brief project-brief" aria-label="${esc(brief.name)} at a glance">
    <span class="eyebrow"><span aria-hidden="true">${brief.icon}</span> ${esc(brief.name.toUpperCase())}</span>
    <p class="brief-purpose">${esc(brief.purpose)} <button class="city-info" type="button" popovertarget="${id}" aria-label="About ${esc(brief.name)}">ⓘ</button></p>
    <div id="${id}" class="city-about" popover>${brief.about.map(line => `<p>${esc(line)}</p>`).join('')}</div>
    <p class="brief-state"><span aria-hidden="true">●</span> ${esc(brief.state)}</p>
    <p class="brief-links">${brief.links.map(link).join('')}</p>
    ${supporterSlot(brief)}</section>`;
}
