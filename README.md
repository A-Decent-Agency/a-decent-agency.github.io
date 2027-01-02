# The Decent Agency Planning Office

**Good things. Under construction.** The landing page for [A Decent Agency](https://github.com/A-Decent-Agency): a cosmic construction site, a public planning office, and a free local-first map editor. Built by The Jolly LaMa / A Decent Agency for useful parts, unlikely connections, and Decent Frankensteins.

Plain HTML, CSS, and browser ES modules. No framework, bundler, build step, account, database, or application server. Apache-2.0.

## Decent City layer (live prototype)

**🏙️ Decent City** in the flight toolbar (or `?city=1`) adds a floating island for
each Canopy creator. It is off by default. Inside a world, **🔗 Share** copies
`?city=1&world=<neighborhood file>`, a link that opens straight onto that island.
The slug survives renames; an unknown slug opens the whole City with a notice.

Gold stands hold each creator's Supporter edition, read live from Canopy's Base
Seller Listings (newest primary offer with stock per project). Buyers choose any
**Qty** up to the editions left, as in Canopy. The card's **◇ Support** button
buys its Qty in one press. The stand or its price sign opens the checkout with Qty
ready, and **◇ Buy** (or Enter) runs every wallet step. The wallet approves exactly price × Qty, and
the quote must match that total. An unsent quote for another quantity is archived automatically.
The buyer is DecentMarket's, vendored from DecentCanopy in
[`vendor/market/`](./vendor/market/NOTICE). Highway editions keep the release-evidenced checkout.

Click an island to enter it. The camera then orbits the world like the landmark
close-up: drag to turn, right-drag or Shift-drag to pan, scroll to zoom on its
centre. One mouse-wheel notch zooms about 6% in every camera mode. **Esc** or
**⤢ City overview** returns to the top-down view.

### Connections, contracts and live work

`scripts/sync-city-connections.mjs` (hourly in `sync-project.yml`) writes
`data/city-connections.json` from public GitHub data only, using
[`js/city-connections.js`](./js/city-connections.js). It covers the last 120 days for every
observed repository and every creator repository in the Canopy snapshot. Bots are
skipped, and a private or unreadable repository is listed as unavailable with no details.

- **🤝 People** (legend toggle, on by default) draws a line from each person to each
  repository per kind of work. The kinds are 🤝 commits, 🏷️ assigned or @-mentioned,
  💬 opened or joined issues or discussions at least twice, and ✅ pull request merged.
  A copied repository counts only commits made since the copy: commits ahead of the
  original for a GitHub fork, otherwise commits since it was created on GitHub. A
  repository counts as copied when it is a fork or when history from before its creation
  was written by someone other than its owner. Original repositories keep their full
  contributor list. Canopy creators
  get one badge over their island; everyone else rings the repository they work on.
  Click a badge for the person's card.
- **Contracts** (legend toggle, off by default) floats an ens_eth_breathe beacon
  for each Base contract high above the worlds that use it. Dashed lines run to those
  repositories, to people registered with the Canopy payroll bot
  (`contributor-accounts.json`) and to live Supporter offers. Click a beacon for its
  BaseScan card.
- Creator buildings raise cranes for open issues and pull requests. Their cards list
  the newest work and the connected crew.
- The landing's **📋 Live planning board** shows the newest building, open and merged
  work across every repository. The Board and Flight tabs use live issues once the
  private Project export is more than 14 days old. Older export cards stay
  available as an archive.

## Private street study (feature branch only)

Run `node scripts/city-preview.mjs` with the Canopy bridge worktree alongside this
one as `../canopy-city-bridge` and the existing ethers install in
`../../DecentCanopy/relay`. Open `http://127.0.0.1:4187/`. Refresh after
[block design](./blocks/README.md) edits; restart after renderer or server edits.
Optional: `node scripts/cache-mint-art.mjs` populates the ignored Office edition
cache. Without it the viewer shows receipt links without the missing images.
Use `node --test tests/blocks.test.js tests/streets.test.js` for local checks.
With the preview running, `node scripts/verify-city-blocks.mjs` uses Playwright
(`PLAYWRIGHT_MODULE` can point to its ESM entry point).

- Tap a street sign, search, drag, pinch or use the camera controls. Books open
  the project; speakers use an available local English voice. Base Supporter
  displays show mint evidence, not live stock or a checkout. Without WebGL 2
  or Three.js, a street directory retains search, project books and file links.
- The toolbar targets a named Canopy tab with the selected creator or project.
  Zooming past the overview navigates in place; use Back to return. This is the
  City side only. The Pages entry point and Canopy are unchanged.
- **✎ under a street sign** opens the neighborhood studio: ground, centerpiece
  and accent for that street's courts. It saves and hands off like the block
  studio ([design guide](./blocks/README.md#design-your-streets-neighborhood)).
- **Try growth** adds a fictional practice street in this browser only, on the
  next free north-facing frontier address. Compare
  `?growth=1`, `4`, `7`, `10` and `20`: each three-lot court keeps its addresses
  when a new fork opens. Practice lots have no Canopy entity or repository links.

**Every verified Canopy creator gets a street.** On a request, at most once a
minute, the server reads Canopy `main` and verifies its signed creator index with
`verifyPublicIndex`, pinned to that one commit. If GitHub is unreachable it keeps
the last City (or uses the bridge worktree's `origin/main`) and says so in the
status line. Newcomers join [`data/city-addresses.json`](./data/city-addresses.json)
at the next addresses, in order of first publication, with starter files in
`neighborhoods/` and `blocks/`. A creator's address is never reissued. A
withdrawn project's lot and file stay reserved until that creator needs the lot
again. The server writes these files into this worktree; commit them with the change.
Selection and art use canonical project IDs, not names or shared repositories.
The Office progress snapshot drives `campusStructure` and `buildCampus`; City
replaces the highway promenade with a smaller frontage to keep cars clear.
Street portraits, banners, sculptures and starter designs are not completion evidence.

**Private preview.** Do not publish it. Joining the Canopy is the City opt-in.
Hosting the City and accepting creators' design changes are separate decisions.
Public paths do not establish collaborations or invitations.

## ENS district refresh (2026-12-07)

Campus signs and framed promenade murals reuse the approved ENS avatars/banners
from Canopy PR #100, with checksum-verified local WebP previews. Sidepanels show
the published description, Pages destination, IPFS contenthash, Base payment
address and Supporter record where present, plus the ENS Explorer tree.
The Agency/Office district gallery includes all 38 published subnames across
31 project identities; 24 have exact public repository bindings. Artwork-only
future identities do not invent repositories, delivered features or mint rights.
The independent ArtFi router does not inherit the lending project's artwork.

The snapshot is the December 7 Ethereum readback, not live synchronization.
Canopy's subsequent contenthash signature remains a separate operation; this
display does not preemptively claim an unsigned update. Pages URLs are unchanged.
Glass kiosks, lighting strips and promenade framing are decorative, batched
geometry. Actual closed issues, outlined proposals and receipt-backed floors
retain their existing separate evidence rules.

Reuse decision: adapt Canopy's `data/ens-publication.json`,
`assets/ens-projects/` and `scripts/project-ens.js` presentation boundaries at
`9fa42973c28148e60e310f41e85880b3940b9a5d`, rather than add another live resolver
or copy creator authorization. Keep the Office's existing identity allowlist,
campus batching and failure notices. Attribution and resized-preview status are
preserved in NOTICE and the panels. Deliberately refresh with:

```sh
node scripts/import-ens-publication.mjs /path/to/reviewed/Canopy EXACT_PUBLIC_COMMIT
node scripts/import-canopy-map.mjs /path/to/reviewed/Canopy EXACT_PUBLIC_COMMIT
npm test
node scripts/verify-city-art.mjs
```

## Base sprint (2026-11-28)

Every Decent app now runs on **Base (8453)**; other chains are retired history.
The control room's **This sprint** panel, the `BASE · 8453` chip, campus side
panels and blue campus roof signs come from one reviewed module,
`js/base-sprint.js`. It lists the shared Ommm v1 token and DLang pools, plus
DecentEscrowV1, DecentSubscriptionsV1 and DecentAirdropV1. Each contract links
to BaseScan, Sourcify and its PR. On 2026-11-28, every listed address had Base
bytecode, a BaseScan verified source and a Sourcify exact match. The module also
lists Base-only docs PRs and retired Ommm prototypes. The December 7 source review
moves Market #93 and Canopy #78/#95 to **merged source / acceptance separate**.
The Busking self-minter (#404), ArtFi #65 and tentative DLang voice week remain
**not live**. This does not re-date the November 28 contract checks or turn source
merges into verified deployments. This is a dated snapshot, not a live chain index.
To change it, edit `js/base-sprint.js` and run
`node --test`.

## Decent Voyager launch tower

Voyager now has a **battle spaceport**: silver runway and approach lights,
fighter hangars, radar control tower, parked ships and the original rocket crown.
Occasional Mandelblum asteroids, fragments and stray lasers are decoration,
not inferred battle telemetry. The Supporter billboard and checkout remain intact.

While the page is visible, the read-only traffic observer checks Voyager's public
stamp/Supporter queues and Base reward events every 30 seconds. **One new request
means one incoming fighter; one confirmed stamp/prize/bundle event means one
outgoing fighter.** Atomic NFT + BNut claims are a single departure. The first
observation establishes a baseline without replaying old history. Three-block
confirmation depth, contract/game-qualified event filters, bounded 500-block
catch-up scans and identity deduplication protect against repeated fleets.
Bursts wait behind six flight slots; pause/reduced motion retains the queue.
Unavailable feeds show an explicit status; ambient ships never stand in for
unobserved payouts. This visit-only observer is not a permanent event index or
whole-ecosystem scanner; GitHub cache delays and deep chain reorganizations can
affect observation. No wallet access, transaction signing or private referee
endpoint is used. It observes queued rewards, not every flight-ticket request.

Reuse: preserve `buildCampus`, `ConstructionScene`'s existing render/pause/clear
lifecycle, `featuredEdition` checkout, and the pinned Voyager Mandelblum
`src/assets/game/rock-1.png` at `fdac2a68dd587ec82ebca43eab59f154946209ea`
(CC BY 4.0, The Jolly LaMa / A Decent Agency; see NOTICE). Event definitions
match Voyager's deployed `VoyagerRewards`, legacy `VoyagerPrizes` and
`VoyagerStamps` contracts; no game clone, new contract or reward issuer is added.
Run `node --test tests/voyager-traffic.test.js` and
`node scripts/verify-voyager-spaceport.mjs` (existing Playwright, `OFFICE_URL`
optional) for baseline, dedupe, error/recovery, queue/motion and browser checks.

The Voyager campus uses the reviewed Canopy identity for
[`TheJollyLaMa/DecentVoyager`](https://github.com/TheJollyLaMa/DecentVoyager).
Its blue-green launch tower has a silver/yellow rocket crown; this is art direction,
not twenty delivered building floors. One receipt-backed floor records v1.0.0,
Base Supporter token **80**, replacement escrow listing **18**, at **10 USDC**. The 3D billboard
and sidepanel use the same checksum-verified front/back artwork and existing
in-map checkout, which rechecks stock and price.

The original mint remains historical listing 10. Supplemental
`supporter-current-listing.json` evidence binds each reserve cutover to the same
edition and price, replacement listing, reserve quantity and confirmed transaction
hashes. Both 3D and sidepanel checkout consume the updated shared observation;
invalid replacement evidence withholds checkout instead of retaining a stale route.

Reuse: existing `projectMints`, `featuredEdition`, `renderSupportCallout`,
`ConstructionScene` billboards and mint-art caching are retained. Supplemental
Voyager's canonical repository is `TheJollyLaMa/DecentVoyager`. Its token #80
metadata/artwork and active listing19 now use that identity, verified on Base.
The corrected back artwork checksum and purchase route are recorded in the
progress snapshot. Original mint receipts and source archive remain historical
evidence, not rewritten transactions.
No new purchase protocol or contracts are added. The actual playable Office clone
is tracked in [issue #20](https://github.com/A-Decent-Agency/a-decent-agency.github.io/issues/20);
Busking adaptation pointers are on [issue #243](https://github.com/TheJollyLaMa/DecentBusking/issues/243).
Neither widget is represented as delivered by the tower.
Legacy Asteroid board references and campus bookmarks route to Voyager without
rewriting historical board evidence. Run `node --test` for model checks and
`node scripts/verify-voyager-campus.mjs` against a locally served Office for the
real 3D raycast, artwork and sidepanel checkout acceptance test
(`OFFICE_URL` optionally selects another served deployment).

## DecentBaskets and DecentAirdrop campuses (2027-01-02)

**DecentBaskets** joins the highway through the reviewed Canopy import
(`decent-baskets`, with a dated repository supplement in
`scripts/import-canopy-map.mjs` until Canopy records the repo). Its frontage is a
woven basket under a neon upside-down umbrella rim, with Supporter tokens inside,
a gold Supporter stand and a basket stall. **DecentAirdrop** gets a neon umbrella
wheel high over a drop pad, with crates floating down under small umbrellas.

Both side panels open with a compact brief from `js/project-briefs.js`: one-line
purpose with an ⓘ popover, current state, high-contrast links (app, repo,
BaseScan) and a Supporter slot. Baskets shows Supporter **#91** (listing **#8**);
its art or button opens the city's existing creator checkout after a fresh Base
read of price and stock. Airdrop shows **Supporter token coming soon**, linked to
[DecentAirdrop#11](https://github.com/TheJollyLaMa/DecentAirdrop/issues/11).
The Baskets app link is Canopy's Baskets project card until a DecentBaskets site
is published. Facts are a dated snapshot; stock is read at checkout.

## ENS website

[planningoffice.decentagency.eth](https://planningoffice.decentagency.eth.limo)
serves reviewed public build `6f142bd`, including generated, checksum-verified
Supporter billboard artwork. Its civic-hall avatar/banner, description,
repository and IPFS contenthash records belong to the DecentAgency owner.
[Public deployment evidence](https://github.com/TheJollyLaMa/DecentCanopy/blob/main/data/ens-project-deployments.json)
records the source commit, CID, artwork checksums and successful Ethereum receipts,
independently verified on 2026-11-05. The public GitHub Pages site remains available.
This is a dated IPFS snapshot, not automatic synchronization; later map/docs
updates do not silently repoint ENS. Gateway caches and avatar/banner support vary.

## October recall and the next five planning towers

### November teams: Pilgrimages V1 and BabelBet preparation

Steward direction on **1 November 2026** gives the existing Pilgrimages and
BabelBet towers distinct scopes, worker responsibilities and public acceptance
jobs. Pilgrimages is a **Base V1 build**: versioned contracts, organizer-approved
rewards, an optional-location journey, shared Decent Head/wallet/IPFS, admin and
personal ankhs, opt-in radio, bunny-hop onboarding and an optional server-side
helper. Base is the current chain; the old Polygon version is retired, and its
legacy obligations require reconciliation before any migration.
Source verification does not promise warning-free wallet simulation.

BabelBet is **preparation only**: update the shared experience and contributor
instructions, quarantine provider/watcher entrypoints and retain future game
decisions. No official or unofficial Duolingo access, new challenge engine,
wager or payout contract is authorized.

Each tower shows workers and an **integration overseer**, linked to real public
issues and milestones. These are acceptance responsibilities, not paid
appointments, automatic agents or delivered-version evidence. Both projects
prepare the existing accepted-work payroll queue/receipt pipeline, with financial
activation left steward-gated. Newcomers can participate freely; paid work
requires agreed acceptance, private contributor registration, funding approval
and a verified settlement receipt. Assistant setup likewise does not activate
an external service.

Public jobs: [Pilgrimages](https://github.com/TheJollyLaMa/DecentPilgrimages/issues)
and [BabelBet](https://github.com/TheJollyLaMa/BabelBet/issues). Planned levels
remain outlined until real acceptance and release evidence exists. Source
project exports and observer snapshots keep their own timestamps.
Both repositories are in the Office's explicit public observation allowlist;
their real GitHub milestone issues form structural bays separately from the
outlined vision levels. A failed observation stays unavailable, never completed.

The **Project recall** disclosure covers every unique public repository in the pinned Canopy registry
with current GitHub source evidence: October merged PRs, issue closures, open
issues, in-flight PRs and recent release tags. Each entry records its observation
time, exact source links and omitted/partial history. These are GitHub counts,
not effort, value, deployment, payment or completion percentages. Closed issues
can be abandoned or superseded; merged code can still be only partially accepted.
The new recall does not silently rewrite the older private-Project export or
`data/progress.json`, so their different timestamps remain meaningful.
The hourly sync refreshes recall alongside progress. Refresh manually with `node scripts/refresh-project-recall.mjs`; it refuses
non-public repository metadata and writes only after all selected queries succeed.
It retrieves up to three 100-item pages per issue/PR list; capped history is
explicitly partial. No private board data, issue bodies, local credentials or
uncommitted donor findings are copied into the public recall.

Every repository campus shows a separate dated public-work section, including
open issues, independently fetched open PRs and recent merged/closed evidence.
Sites without private-Project cards still have public signposts; they do not
receive invented board jobs or completion statuses. Project-card notes retain
their export date. Curated project reviews retain their own dates, and generic
wayfinding identities explicitly say when no reviewed artwork is available.

Steward direction from **31 October 2026** adds five distinct **outlined planning
towers**, each with five proposed levels, a first acceptance test per level,
existing-source/issue signposts and a connection to the original founding map:

- **DecentLending / DLend**: the proposed product rebrand over the existing
  `TheJollyLaMa/ArtFi` identity. Local opportunity discovery, settlement policy,
  onboarding, a portable host-controlled widget and a bounded pilot. The
  creator-advance lifecycle and purpose-fund payroll router remain separate.
- **JollySimSiddhi**: coherent runnable baseline, local household notebook,
  practical sensor experiments, a proposed cadCAD-compatible what-if sandbox
  and consentful local opportunity/helper loops.
- **DecentPilgrimages**: read-only journey baseline, sponsor reservation/claim
  accounting, presence/consent policy, local welcome and a bounded journey pilot.
- **A Jolly Decent CodeCamp**: first-hour setup, issue/branch/test/PR learning,
  the original Arduino creative/home track, explicitly funded opportunities and
  a reproducible teach-forward capstone.
- **BabelBet**: invite/counter/agree, credible evidence/outage policy, durable
  challenge lifecycle, test-only settlement and a no-stakes language/opportunity
  pilot. Historical Aave/yield remains a separate undecided branch.

These levels live in `js/revival-plans.js`, **not synthetic GitHub board cards**.
They do not create Done items, clean mint-backed floors, schedules, contract
deployments, bounty amounts or automatic payouts. Planned crossovers are dashed,
labeled proposals and carry a receiving-app integration acceptance test. Private
or redacted board cards still cannot acquire a public project identity. Filtering
does not invent missing project neighbors. A tower's height is schematic vision,
not product readiness. Current real jobs remain separately visible in each site
plan, and the receipt-backed delivered-floor model is unchanged.

The original **BabelBetUseCase.pdf** supplied by the steward is preserved as a
bounded PNG reproduction plus a small JPEG scene overview, behind the camera.
No invented diagram replaces its symbols or layout. Its page shows invitations,
counteroffers, staking/token creation, library/history, watcher, payout and yield;
source presence does not prove those flows are operational. SmartHome references
lead to the unchanged local PDF viewer at the relevant page: household/local
opportunities (1), CodeCamp (2), journey/GeoRewards (5), and Arduino curriculum
(6). A later Lucid-source import remains separate from PDF appearance.

Reuse decision: consulted Canopy's curated offers/needs and the actual committed
ArtFi protocol/router tests and symbols at `b14e7c6`, JollySimSiddhi API wiring at
`e643800`, CodeCamp README/calendar exercise at `492c409`, Pilgrimages map/claim
model at `7b97c4a`, and BabelBet committed challenge/watcher at `dbd3dd4`.
Adapt their **intent, source signposts and acceptance questions** into the Office's
existing campus, archive and evidence-rendering helpers; do not copy legacy
credential/location handling or financial logic into current products. No donor
repository is edited. License/runtime/chain/storage differences prevent treating
these candidates as tested integrations. No cadCAD implementation is claimed.

Run `npm test` and, with the existing browser tooling,
`PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node scripts/verify-revival.mjs`.
Checks cover all five proposal towers, 25 acceptance levels, exact card/privacy
partition, dashed-proposal semantics, pinned-catalog recall, original-map
dialogs and navigation, mobile layout and preserved legacy flight behavior.

## Local-file planning studio and SmartHome archive

**Make your own map** now opens a full diagram studio, lazily loaded only when
that tab is selected. Shapes, text, colors, connectors, groups, layers, multiple
pages, arrangement, undo, and pan/zoom come from the pinned, self-hosted draw.io
v32.6.9 engine. Open/download editable `.drawio` or `.xml` files; browser-generated
SVG and PNG current-page exports are separate from the editable original.
PNG output automatically downscales above eight million pixels; the editable
download retains all pages. Office node-map
JSON can be opened as an adapted diagram with labels, notes, kinds, colors,
positions and edges. This is a one-way adaptation, not a generic Lucid/PDF/SVG
object importer or bidirectional 3D synchronization. **Use simple node map**
retains the original browser-saved editor, JSON import/export and explicit
bring-your-own IPFS/GitHub controls without migrating or overwriting its storage.

The studio holds work in tab memory, not browser storage or a server. Download
before closing/reloading; an unsaved-change browser prompt is a best effort, not
a backup. Switching Office tabs keeps the studio frame and its work in memory.
Downloads are the persistence mechanism; there is no automatic cloud save,
collaboration backend, AI service, wallet requirement, or application upload.
Both editor and PDF engine are bundled, not loaded from a third-party iframe or
CDN. Editor CSP allows same-origin static assets but blocks external resource
requests and forms; local/offline configuration disables cloud integrations,
plugins, tracking and service-worker registration. Imported external images and
fonts are not fetched. Online shape search, server PDF export, remote fonts,
cloud storage, and network integrations are intentionally unavailable. The
surrounding Office still has its existing public-data requests, fonts and
wallet/explicit pinning options; the studio's isolation is not a claim that the
entire Office operates offline. A fresh visit still needs the static site assets.

The **SmartHome 4.0** entry behind the camera uses a faithful 1600 x 1006,
approximately 93 KB first-page overview from the user-supplied Lucid PDF, not an
AI redraw. Its full-drawing link opens `studio/archive.html`: select the original
SmartHome PDF locally to see all ten pages, with its symbols, text and spacing.
The original PDF is **not included in the repository or public deployment** and
is never uploaded or stored by the viewer. The preview alone is not the full
ten-page archive. Public full-source hosting remains a separate publication
decision; a future Lucid import can recover editable objects where supported.
Current-work signposts distinguish steward-described lineage and integration
leads from verified shipped implementations. **Visit this project in today's
street** returns from the archive to the corresponding existing campus and
forward camera; unavailable filtered destinations are disabled, not invented.

PDF.js renders only to a viewport-sized canvas capped at **2,000,000 pixels**,
including on high-DPI displays, rather than a bitmap at the document's enormous
natural dimensions. Output-canvas limits do not bound all parsing, font,
embedded-image or browser memory. The file limit is 80 MB. Zoom reaches 512x
the fit-page overview; pointer drag, wheel, buttons and keyboard navigation work.
Page rendering errors are surfaced, PDF scripts/forms/attachments/links are not
activated, and closing destroys document resources. The text summary and
present-day signposts supplement, but do not replace, visual PDF access.

### Dependency provenance and reproducibility

Reuse decision: the Office needs structured, Lucid-like local-file diagramming
and faithful access to its giant founding PDF. The existing Office
`js/editor.js` validation/starter/storage model is reused for legacy-map import;
DecentCanvas's uncommitted `js/components/DecentCanvas/index.js` is a Three.js
scene, not a diagram editor, and is left untouched. Canopy's curated
`data/agency-map.json`, current Office issues and worktrees were checked; no
full editor was identified within that search scope. Adapt draw.io at
`dcd4f1ba3e8ebca47286ec2524e866a05b04afcd` plus PDF.js 5.4.296 instead of
building a second diagram engine. Runtime/auth/storage differences are kept
explicit: no diagram accounts/backend or automatic public pinning, and no
assumption that a PDF contains editable diagram objects.

The third-party runtime totals about 88 MB **on disk**, mostly lazy shape,
language and image assets; it is not all downloaded on landing. Provenance is
recorded in `vendor/studio-provenance.json`. Keep upstream license/notices and
stencil/icon terms; do not imply draw.io or Lucid affiliation.

Vendored static assets are checked in, so normal serving has no build step.
To regenerate them deliberately:

1. `npm ci --ignore-scripts`
2. Obtain/extract the public draw.io source archive at the exact revision above.
3. `DRAWIO_SOURCE=/absolute/path/to/extracted-source npm run vendor:studio`

The script checks the pinned `app.min.js` SHA-256 before copying and records the
Office boot/CSP modifications. PDF.js is copied from the exact npm lockfile
version. No original private/local PDF is copied by this command.
On macOS, regenerate the historical overview explicitly with
`swift scripts/map-preview.swift /path/to/source.pdf assets/historical-maps/smarthome-preview.jpg`;
this draws only the first-page thumbnail and leaves the PDF unchanged.

Validation: `npm test` covers canvas bounds, zoom invariants, map adaptation,
protocol origin/window checks, XML rejection, archive assets and existing Office
behavior. With an existing Playwright install and a locally served Office:

```sh
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs \
OFFICE_URL=http://127.0.0.1:8073/ MAP_FOLDER=/path/to/local/maps \
node scripts/verify-studio.mjs
```

The browser helper verifies editable-file reopen, SVG/PNG downloads, all ten
actual SmartHome pages when supplied, zoom/pan, canvas limits, resource close,
mobile startup, and no external requests/network writes during studio use.

Supporter checkout accepts the release-evidenced 10 or 100 Base USDC price.
The observer, 3D sign, sidepanel, dialog, exact approval, listing rechecks and
confirmed purchase event use that same price. Existing editions remain 10 USDC.

Each project's newest approved storefront edition stands as a raised roadside
billboard beside its campus and appears as a **Support this build** card near the
top of the sidepanel; older editions remain smaller cards. Both reuse the same
validated storefront (no new checkout route), and nothing appears without one.
BigNuten v3.3.0 (token 76, listing 6) is the first billboard on a non-widget
health campus.

Calendar, Pilgrimages and Canopy are included in the public release observer.
Their campus billboards and Support cards use the same receipt and approved
storefront checks; preparing a release or publishing art alone does not display
a buy button or add a delivered floor.
100-USDC external routes explicitly carry `priceUSDC=100000000`; deploy the
compatible Head checkout before publishing those routes. This adapts
DecentHead's `scripts/supporter-metadata.mjs` / `scripts/supporter-protocol.mjs`
and Market's frozen-manifest minting rather than creating another mint contract.
Price support alone does not mean Busking is minted, listed or ENS-deployed.

## Project highway / living construction

The landing road now contains **project destinations only**: actual public-repository campuses and the independently modeled settlements entity. Shared operating standards, milestones and unassigned cards live at the **Town Hall planning desk**, not as jargon-heavy highway construction sites. Milestones with explicit public project ownership live inside that project. Calendar's reviewed public blueprint now belongs to its explicitly referenced public repository campus. Matching never guesses private names or ownership from title keywords. Every board card still appears exactly once; private/redacted records retain their original redaction and are not reclassified as private project identities. Old checkpoint/workstream links resolve to the containing project or Town Hall rather than breaking.

Architecture is a labeled steward milestone, not a calculated completion percentage. Busking's “Version 1 construction complete” records the steward's 25 October direction, **not** an invented GitHub v1 release. The performance tower has a stage and equalizer roofline; Canopy has planted terraces; Head a gateway pavilion; Market stalls/awnings. These are original procedural designs using Three.js primitives, not copied game assets.

### Visitor-ready city landmarks

The November art pass adds recognizable public-project frontages and grounds:
BigNuten's gym/training/nutrition campus, the Office's Town Hall, a Pilgrimages
temple, a DJuke music museum, Busking's concert venue and street-performance corner,
Invoice/Escrow/NDA business or legal offices, a DBuskRadio listening station and a
DVert design studio. Head and Market retain their gateway/market identities.
These are artistic metaphors, not physical facilities, verified product features,
legal protections, custody assurances or funding claims. Accessible sidepanel
landmark descriptions preserve that distinction in both 3D and the mobile list.

Decorative boxes share the existing per-campus instanced batches. No new remote
models, fonts, textures, animation loops or runtime dependencies are introduced.
The main evidence-driven tower, outlined proposal levels, issue skeletons, satellite
streets, job cards, mint receipts and checkout gates remain separate and unchanged.
`js/campus-art.js` matches exact public repository identities, not title keywords
or private cards. `scripts/verify-city-art.mjs` measures geometry budgets,
checks that building generation never mutates evidence, and captures desktop
views while checking the 375/320px fallback. Run with the same `OFFICE_URL`,
`PLAYWRIGHT_MODULE` and `SCREENSHOT_DIR` options as the existing browser checks.
Use **Street / landmark close-up** for the frontages: it focuses on the grounds and
temporarily hides floating wayfinding text, without removing evidence or jobs.
Other cameras restore those labels. The panel can still tuck away for a clean view.

The three widget campuses link pinned, published clone/adaptation guides and their
existing ENS/mint/listing snapshots. DJuke (`djuke.decentagency.eth`, token 72),
DVert (`dvert.decentagency.eth`, token 73) and DBuskRadio
(`dbusk.decentagency.eth`, token 74) already have independent repositories and
Supporter editions. No duplicates are minted or registered. October 24 release
evidence is not a new live resolution/stock check; the existing receipt-bound
checkout rechecks terms. Clones must replace original support identities/config,
retain attribution, and test lifecycle, consent and their host adapters.

Only version-matched published Supporter mint receipts produce **clean delivered floors**. Head, Market and the three standalone widgets have observed receipt-backed floors; a release tag, preparation manifest or stale release prose is insufficient. Current active/blocked jobs occupy separate scaffolded yards with crates and barriers, while clean editions retain landscaping and no build cranes unless a new active job starts. Further minted versions add floors, capped at twelve visible floors; details retain the actual observed edition list. The latest twenty releases are examined; a full page is labeled partial. Receipt data is source-reported verification, **not a new independent chain audit**, a funding balance or proof of project-wide completeness.

GitHub language byte totals scale the footprint logarithmically within a bounded range. They are public Linguist source-size observations, not lines of code, value, effort, budget or a readiness score. Repositories outside the observer allowlist use a neutral footprint and explicitly unavailable size evidence.

Offramps, project signs and pinned project-owned artwork are visible in 3D. Highway and project-to-project signal packets illustrate recorded integration paths, not actual network traffic, usage, balances or payments. Ambient rendering is capped at 12 fps; piloting at 30 fps. Pause, reduced motion, hidden tabs and inactive views stop animation. Mobile/save-data visitors keep the complete list fallback and can opt into flight.

The double-arrow tab on the **left edge of the site panel** slides it offscreen to the right; the tab remains at the screen edge to restore it. It works in normal and fullscreen views, shares state with the fullscreen panel control, and retains the choice while navigating sites or tabs for the current page session. Tucked content is inert for keyboard navigation; reduced-motion visitors get an immediate transition.

**DecentSettlementsRouter** is a separate infrastructure entity/tower, currently sourced from ArtFi rather than a separate repository. DLend is a lateral consumer, not its parent. The tower's five outlined levels describe the makeover of an existing, steward-reported operational router; they do not create transaction totals, duplicate lending jobs, or inherit ArtFi mint/release floors. Proposed paths connect DLend to the router and the router to Canopy/Office. Actual public consumer/fund/payment paths need chain-qualified reconciliation under [ArtFi #62](https://github.com/TheJollyLaMa/ArtFi/issues/62) before being labeled verified. That issue covers independent Canopy visibility, shared/separate/hybrid custody decisions, authority, fund accounting, continuity and coordinated migration/redeploy approvals. No contract or consumer deployment is changed here.

The **Human needs / cultural beacons** disclosure and each campus's relevant lenses connect livelihood, health, joy, language/learning, essentials, refuge, connection and continuity. These overlapping steward-directed associations are not universal rankings, credit eligibility rules or evidence of outcomes. BigNuten remains primary, router financial visibility needs attention now, DLend is the next scoped revamp, and the other revivals remain staged discovery.

Supplemental proposal levels sit above existing milestone-driven main-tower levels, without replacing their issue-based structures, grounds buildings or fractal satellite streets. Mainline Canopy roof-city navigation, stable site/card addresses, published snapshots and repository-triggered sync remain intact. Integration acceptance covers both existing site sharing and the archive/studio/new towers.

The larger canvas has **Ship / highway**, **City / orbit**, **Top-down site plan** and **Whole universe / atlas** cameras, zoom controls, and drag-to-orbit outside ship mode (also usable with motion off). Fullscreen expands the scene with in-canvas destination/camera/panel controls. Unsupported native fullscreen uses an explicitly labeled expanded-window mode; failures are surfaced. Escape exits fullscreen. Each campus has a physical 2D job-board sign and an accessible 2D connection/job plan using the same published item IDs, Project/Component, Status and Priority metadata; selecting a job opens its source details and emphasizes its building's connection lines.

The **Past / old plans** camera points behind the starting route to an archival gallery. A persistent reminder offers **Turn around / look back** and **Return to the road**; the posters open an accessible archive with readable previews, full-resolution map links, historical context, privacy caveats, questions, and links to current related issues. Compact previews keep the 3D scene light, and full-resolution images are not decoded until opened from their links. The archive preserves the user-supplied `DecentAgency.pdf` and `A Decent and Jolly Maslow Hierarchy.pdf` as image reproductions, not the original PDFs. The complex map's “rd13 · 10 Mar 2022” label and PDF export date are both retained as provenance clues, not a claim that every diagram label is current. Its wallet/NFT-gated mapping, token, personal-data, and simulation concepts are explicitly historical proposals—not current product, privacy, governance, or payout commitments. Links to Canopy, BigNuten, DecentCalendar, Busking, BabelBet, and JollySimSiddhi point to existing projects/issues; they do not imply those proposals have been delivered.

### Direct building addresses

Every project building, milestone checkpoint and workstream yard has a stable
`?site=<site ID>` address, independent of its position along the road. Use **Share
site** in the site panel or **Share site / card** in a public card's side panel.
The sharing dialog provides a selectable URL and a **Copy link** button; blocked
clipboard access leaves the address visible with an explicit error. Card links
add `&card=<published card ID>` to open the card at its site.

For example, [DecentHead](https://decentagency.space/?site=project%3Athejollylama%2Fdecenthead)
and the [DCal public blueprint checkpoint](https://decentagency.space/?site=PVTI_lADODD7ovc4Bn91hzhELHuo)
can be opened directly. DCal's checkpoint is the approved public plan, not a
completed standalone Calendar campus.

Links resolve after the public snapshot loads, clear local search/view filters,
and select the same site in 3D or the mobile/reduced-motion 2D view. Back/Forward
restores shared destinations. A missing site/card is reported explicitly without
recovering withheld data. Shared URLs preserve the current deployment path
(including IPFS subpaths), but exclude other query parameters, wallet state and
local-editor data. Recipients see the latest public roadmap, not the sender's
snapshot. A local editor node cannot be shared by URL; use its JSON export.

Validate link resolution with `node --test tests/site-links.test.js`.
For desktop/3D and mobile/2D browser acceptance, serve the site and run
`OFFICE_URL=http://127.0.0.1:8000/ node scripts/verify-site-links.mjs` with
Playwright available (`PLAYWRIGHT_MODULE` may point to an existing installation).

The public Canopy map is imported from `data/agency-map.json` at `d7d087e4bca04803b93a0335b9a9ca0144b1953b`, with 35 public project references and all 34 public-endpoint relationships, their independent entity IDs, types/evidence/caveats and dated briefs preserved. The four approved ENS websites have public transaction/artwork evidence. Calendar v0.1.0 has token 77 / listing 7, corrected Pilgrimages v0.1.1 token 78 / listing 8, and Canopy v0.1.0 token 79 / listing 9, each independently verified and published at 10 USDC with 1,000 initial editions. The Office reuses its existing generic edition galleries, checksum-verified art cache and 3D billboards; checkout accepts both legacy implicit 10-USDC URLs and matching explicit prices, rejecting mismatches and duplicate parameters. Optional development support does not certify booking settlement, journey activation or production readiness. Stock is a dated observation, rechecked at checkout. Frozen art/metadata and existing pre-mint ENS snapshots remain unchanged. Proposed links are dashed; observed/reported history is not upgraded into a tested integration. The unfiltered route includes contextual public project sites so these endpoints remain visible; they do not create synthetic board tasks. Filtered routes include only actual matching cards. Private graph endpoints are not reconstructed. To deliberately review/import a newer public registry, run `node scripts/import-canopy-map.mjs /path/to/reviewed/Canopy-checkout`; this is not an automatic whole-library scan.

Sidepanels show approved local ENS previews with source/license credit and resized-WebP attribution. The December 7 readback replaces the old October avatar-service observations for the explicitly matched projects. Original IPFS image URIs and public transaction evidence remain inspectable. The Office neither follows arbitrary mutable artwork URLs nor writes ENS records.

Project detail disclosures adapt DecentCanopy's provenance-first card pattern (`scripts/agency-map.js` at `6a45fff8620f289028538309efa36d754756b4c2`: readiness, evidence, connections) rather than copying its application-specific treasury or creator-auth logic. The existing Office dock remains responsible for source cards and dependencies. Receiving-app validation covers exact card partition/privacy, six architectural landmarks, refreshed release signs, unavailable observations and desktop/mobile flight behavior.

Public activity is automatically collected hourly into `data/progress.json`; the private board snapshot is exported only when its separate read secret is available. Visible pages recheck publications every five minutes and on return. Refresh errors retain prior data with an explicit failure label. This is scheduled observation, not a live socket or a guarantee that an unedited board knows about a release. New architectural stages and approved integration paths still need deliberate curation; no board writes or private-data publication is automated.

### GitHub planning alignment

With steward approval, `scripts/align-planning.mjs --apply` adds public-allowlisted **Project**, **Component**, **Delivery version** and **Priority** text fields, keeping Status/Horizon/dates and existing visible columns. Components initially reuse explicit Workstream values (not inferred code ownership); unknown mappings remain shared yards. Priority translates the existing Horizon, not an invented achievement score. Delivery version is populated only for portfolio editions with mint evidence, not retroactively attributed to every task. Private/redacted records do not receive or publish these new fields.

The script is dry-run by default and must be run against a freshly exported board. It reconciles the shipped M1 reuse desk to Done and M2 public activity to In Progress, with source links and remaining full-acceptance gaps; it does not close M2 just because the bounded observer shipped. It also corrects the whole-library Portfolio view filter and exposes the new fields in supported board/table views. GitHub's roadmap API does not support visible-field columns; it still uses those same underlying items/status/outcomes. Dates are retained as planning windows, not fabricated actual completion dates. Alignment is an explicit steward operation, never part of the hourly read-only observation workflow.


### Issue skeletons: planned levels and grounds

Every observed public repository can plan its building with ordinary GitHub milestones. The observer reads titles, issue counts and bounded closed-issue reasons (up to 300 closures per milestone); inconsistent or over-limit observations are explicitly unavailable and retain prior public evidence when available.

- `Level N: <name>` stacks a tower level, in N order, above any delivered version floors.
- `Grounds: <name>` raises a nearby structure behind the tower (six nearby slots; more move onto cul-de-sac lots).
- Other milestones are ignored, so existing release milestones keep working.

Each issue in a planned milestone is one structural **bay**, with up to 16 bays per level and 8 per grounds structure. Open issues show bare steel on a concrete deck. Observed `completed` closures clad bays; `not_planned` or unknown closures do not count as delivered. A structure looks **finished** only when all nonzero issues closed as completed. Legacy feeds without closure reasons retain their original rendering but are labeled unverified in the panel. Completed GitHub state still does not establish product acceptance or deployment. An empty milestone stays an outline. The panel retains counts, reasons and milestone source links.

To plan a project: create the milestones, assign each planned issue to exactly one, then close issues with the appropriate reason as work lands or moves. The next sync (or a manual run of **Sync GitHub Project snapshot**) updates the building. Issue counts are planning evidence, not a quality, readiness or funding score. Finished levels never create receipt-backed version floors.

The November sweep reuses Canopy's reviewed current-state/next-action/update cards in
the Office, deliberately pinned to the imported source revision. Independent entity
IDs survive both the city graph and navigation without inheriting source-repository
jobs or releases. Recent recall is a separate seven-day view; October totals remain
an archive, and not-planned closures are explicitly not delivery. The compact panel
shows dated briefs before optional technical, receipt, historical and five-level
proposal disclosures. Run `node scripts/refresh-project-recall.mjs` for recall and
`node scripts/import-canopy-map.mjs /path/to/reviewed/Canopy-checkout [revision]`
for a deliberate committed registry import. Publish that source before relying on
its public evidence links.

### Sprawl: cul-de-sacs when a tower is full

A main tower holds at most 12 stories (base floors plus planned levels). Further levels become six-story **satellite towers** on cul-de-sacs that branch outward and behind the campus, away from the highway. Each cul-de-sac has three lots; extra cul-de-sacs branch from the previous ones as a small fractal tree. Every level still appears in the side panel with its tower and cul-de-sac. The layout is pure and tested in `js/project-campus.js` (`culDeSacLayout`, `issueSkeleton`); its branching adapts DecentCanopy's `scripts/spiral.js` `placeBranch` / `angleOffsets` pattern.

### The Canopy city

DecentCanopy's roof carries a top-down city of the curated Canopy registry (`js/canopy-registry.js`, imported from DecentCanopy `data/agency-map.json`). Branches follow mapped connections outward from DecentCanopy; each disconnected cluster branches from the hub. Every branch gets an angular wedge in proportion to its leaves. Mini-building height follows observed planned structures; steel caps mark open ones; grey buildings are not observed yet. Selecting one flies to its site. Use the **Top** camera on DecentCanopy for the canopy view.

`canopyCity(registry, feed, { root })` in `js/canopy-city.js` accepts any registry with the same `{ projects, connections }` shape, so another steward's agency map could render their own close-up city. The office does not fetch third-party registries today.

### Automatic updates from observed repositories

**Sync GitHub Project snapshot** runs hourly and also accepts a `repository_dispatch` of type `repo-changed`. Observed repositories send one through the reusable `.github/workflows/notify-planning-office.yml` workflow when issues, PRs, milestones, releases or default-branch pushes change. Bursts collapse into one pending sync.

To wire a repository:

1. Copy `templates/notify-planning-office.yml` to its `.github/workflows/`.
2. Add the repository secret `OFFICE_DISPATCH_TOKEN`: a fine-grained personal access token whose resource owner is A-Decent-Agency, limited to `a-decent-agency.github.io`, with **Contents: Read and write**. Store it only as a GitHub secret.
3. Review its public Canopy inventory entry and deliberately import the published revision with `node scripts/import-canopy-map.mjs PATH_TO_CANOPY REVISION`. Both progress and recall derive their allowlist from that pinned registry; runtime collectors never discover arbitrary repositories.

Without the secret (and for fork PRs, which receive no secrets) the notifier logs a notice and skips; the hourly sync still catches up. The payload names only the repository and event type.

### [Canopy directory and short links](https://decentagency.space/go/)

`https://decentagency.space/go/<creator>/` and `/go/<creator>/<project>/` open that creator or project on the Canopy
(`?view=1&entity=decent-creator:<wallet>` or `decent-project:<wallet>:<key>`). The creator QR codes encode them, so a
printed code keeps working when the destination moves. `go/index.json` preserves version 1 `links` for
signed profiles; `catalog` records separate planning paths, `editions` lists exact Base assets and
`discovered` retains later minter bindings. Pages serves it with `access-control-allow-origin: *`.
The directory and City link to these same routes. Optional `declared` fields are public signed profile
data: `ens`, `website`, `repositories` and Base `ledgers` (chain ID, address, label). They are not redirect
targets, resolver readbacks, verified deployments or permissions. The redirect keeps wallet storage and
OAuth on the current Canopy origin; **Share view** can still reproduce a particular camera and filters.

Join integrations by `entity` (creator wallet, plus project key for projects), never by name or slug.
Good Name Service resolution should preserve the source and verification time separately. A CREATE2
prediction needs chain, factory, salt and init-code hash; it is not a deployed contract or proof of a
creator's authority. Neither integration is enabled by publishing this directory.

The searchable [tree](https://decentagency.space/go/tree.json) reconciles public Agency and ENS catalogs,
Office work, progress, recall, City, signed ledgers and signed creators. Counts overlap. A project can lack
a repository or share one. External references, unassigned public candidates and historical contracts are
not current Agency deployments. The job does not crawl personal or private repositories.

`/go/<creator>/<project>/supporter/<id>/` opens the exact Base edition, even without a sale. The
project's proposed Agency name is `<project>.<creator>.decentagency.eth`, with `supporter` and numeric
edition children. These are proposals, not resolver readbacks or changes to existing release-version names.
`/go/decentcanopy/decentbaskets/` is the unsigned planning branch. Future ERC-721 baskets require a
reviewed collection, verified custody and a purchase panel before issuing the two aliases in `basketPlan`.
Neither asset approvals nor ENS writes are part of generation.

**Brand folders.** Tell a person or AI tool: *use the icons in
[`https://decentagency.space/go/brand/index.json`](https://decentagency.space/go/brand/index.json)*. Each scope has a
`decent-brand-v1` manifest and a gallery: `/go/brand/` (the Agency, with every creator and project grouped),
`/go/<creator>/brand/` and `/go/<creator>/<project>/brand/`, emitted only when the node has at least one asset.
Assets come from `publication.profiles[<ens name>].artwork` in Canopy `data/ens-publication.json` (avatar, header,
with `sourceSha256`), the fields the vendored signed-record validator already normalizes (creator avatar and header,
project image and banner) and the reviewed icon list `data/brand-assets.json`. Licenses and attribution appear only
where Canopy's `art-credits.txt` and NOTICE files state them; the seven concept emblems are flagged as not official
logos. Retired Artizen banyan/tree artwork is never listed. Proposed ENS names are `brand.decentagency.eth` and
`brand.<proposed project name>`; nothing is written. `brand` is a reserved slug, so no creator or project is issued it
(issued slugs never move). Edit `data/brand-assets.json` to add an icon: it is read offline and appears on the next run.
Projects with artwork but no issued slug appear only as groups in the Agency manifest.

Reuse: DecentCanopy `409d0d34` `office-projects.mjs` and `creator-mint-proof.mjs` supply the identity
rules; the Base ledger verifier is vendored unchanged. Agency emblems and the two OutReach sessions
cover #70–84, then confirmed creator-minter project hashes at Base block 78178712 cover #85–90.
The daily build reads later registrations at one confirmed Base height. A missing signed parent or
lost issued edition fails the refresh rather than relabeling a printed link. A local build with an
explicit creator file uses sibling Canopy data and the last discovered bindings, without live chain reads.
Check with `node --test tests/go-links.test.js tests/agency-brand.test.js`.

- `scripts/build-go-links.mjs` reads Canopy's `data/decent-creators.json` at the current Canopy `main` commit, verifies every
  wallet signature with the vendored Canopy records and rewrites `go/`. Pass a file or URL to use another copy. Pure rules
  live in `scripts/go-links.mjs`.
- Slug: the name lowercased, accents dropped, everything else collapsed to `-`. An earlier-published creator keeps a contested
  slug; later ones get `-2`, `-3`. An issued slug stays with its creator or project through renames.
- Each page redirects at once with `location.replace`, keeping the visitor's query (for example `?ref=alice`) and hash; the
  link's own `view` and `entity` win. Without JavaScript a `<noscript>` meta refresh opens the plain target. Targets must be
  https under `https://thejollylama.github.io/DecentCanopy/`.
- **Refresh go links** (`.github/workflows/go-links.yml`) runs daily, on demand and on a `repository_dispatch` of type
  `canopy-creators-updated`, and commits only changed pages. **Deploy Planning Office** runs after it.

### IPFS mirror

GitHub Pages stays primary; IPFS is the resilient mirror ([#59](https://github.com/A-Decent-Agency/a-decent-agency.github.io/issues/59)). After each successful **Deploy Planning Office** run on `main`, **Pin City to IPFS** (`.github/workflows/pin-city-ipfs.yml`) downloads that run's `github-pages` artifact, so it pins exactly what Pages served. `scripts/pin-site.mjs` (adapted from DecentCanopy `scripts/pinSite.js`) uploads it to Pinata as one CIDv1 folder named `decentagency.space City <sha>`. It records `cid`, `sha`, `pinnedAt`, `gateway` and recent versions in `ipfs-site.json`. An unchanged site is not pinned again. The three newest versions stay pinned; older ones are released unless DecentCanopy `data/agency-pins.json` protects them. `ipfs-site.json` is not part of the Pages assembly, and its `[skip ci]` commit is pushed with `GITHUB_TOKEN`, so it never triggers another deploy. Run it manually from Actions, optionally with a deploy `run_id` or `force`.

Then `scripts/dnslink.mjs` sets TXT `_dnslink.decentagency.space` to `dnslink=/ipfs/<cid>` (TTL 300) through the Cloudflare API v4, updating the existing record or creating one. That makes `/ipns/decentagency.space` resolve to the latest City.

Actions secrets (org or repository):

- `PINATA_JWT`: Pinata JWT with `pinFileToIPFS` and `unpin` (or admin) scope.
- `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ZONE_ID`: a token scoped to the `decentagency.space` zone with **Zone > DNS > Edit** only, never account-wide or registrar access.

Each missing secret produces a notice and skips its step; the run still succeeds. A manual run without `PINATA_JWT` dry-runs the artifact (file count, size, digest). DNSLink stays dormant until DNS moves to Cloudflare and both Cloudflare secrets exist.

## Run locally

From this repository:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/` (not `file://`; modules and snapshot fetches need HTTP). Local asset URLs are relative, including the data fetch, so the same directory works on GitHub Pages, a subpath, or a path/subdomain IPFS gateway. Include `.nojekyll` when publishing to Pages.

Three.js **0.169.0**, OrbitControls, and ethers **6.13.4** come from the pinned jsDelivr import map in `index.html`. Ethers loads only after a wallet-connect click. Typography uses optional Google Fonts with system fallbacks. CDN connectivity is needed for 3D and wallet features; a failed 3D import/WebGL context falls back to the complete 2D list. IPFS hosting is not a promise of offline CDN availability. Nothing connects a wallet, requests accounts, signs, pays, or changes chains automatically. The isolated `js/decent-head/` adapter discovers EIP-6963 wallets (with a chooser for multiple providers) and falls back to `window.ethereum`; it can be replaced by DecentHead vNext later.

## Explore the marathon

The office uses a checked-in, privacy-filtered snapshot of [DecentAgency — Agency Marathon](https://github.com/orgs/A-Decent-Agency/projects/3), project node `PVT_kwDODD7ovc4Bn91h`. The source project is private: visitors do **not** need access or a token to view the public snapshot. GitHub source links may require access.

- **Board:** Todo / In Progress / Done / Blocked, six spatial cards per column per page. Pagination keeps dense boards usable; the 2D list always contains **all** matching items.
- **Construction flight (landing view):** a perspective highway of project campuses and the independent router. Shared planning work is organized inside Town Hall; explicitly owned milestones stay inside their project. Every matching public item appears exactly once. Original card dates/status remain in the board, roadmap and detail views; technical milestone names do not become extra road destinations. Grouping does not invent dependencies. Spacing is navigational, not proportional to time, effort or budget. Select a project or click its sign, then inspect its source cards.
- **Roadmap:** milestones positioned by Start (or Target if Start is missing), duration lines to Target, a UTC today marker, and an undated staging area. Dates are plans, not promises.
- **Workstreams / Canopy:** orbit clusters by Workstream, eight spatial cards per cluster per page. Dependency lines are solid cyan; crossovers are dashed gold. Parsing recognizes milestone identifiers (`M1`), linked item URLs, and repository-name arrows (`decent-canopy -> big-nuten`). Prose is retained in the side panel, not guessed into edges. Only endpoints on the current spatial page are connected.
- **Repo passports:** Portfolio cards colored by Role (legend below the scene), sized and raised by Baseline met count.
- **Reuse & Standards:** Shared solution / Standard / Decision shelves.
- **Project view selector:** all exported GitHub view names, layouts and filter strings are preserved in the snapshot; supported filters reproduce the current field:value / quoted value / comma-OR / negation views across the spatial tabs. The office reinterprets these as 3D views; it does not clone GitHub's private column order, hidden fields or table configuration. Future GitHub filter operators beyond this subset need an adapter update.

Search works across titles, public notes, and fields. Orbit by dragging empty space, zoom with the wheel, hover for a title, click for full fields and safe Markdown notes. Use **2D list** for keyboard-accessible cards, or **Motion off** to stop animation. Reduced-motion preferences, small screens and `saveData` default to the list, without loading WebGL. Arrow keys/Home/End switch tabs; Escape closes card details. Empty states and network errors leave the local editor usable.

### Fly between construction sites

Focus the flight canvas: **W / up arrow** thrusts, **S / down arrow** reverses,
**A / D** steers sideways, **Q / E** changes altitude, **Shift** boosts, and
**Space** pauses. Dragging steers too; it does not orbit the whole canvas. Labeled
hold controls support touch. You can maneuver 24 units either side and 16 units
above/below the curved route, but cannot leave its endpoints. Steering cancels
auto-pilot. Motion off or pause turns destination selection into an instant jump.
The original orbitable board/roadmap, complete list, and local editor remain.

Site footprint follows public card count. Crane density follows **explicit
In Progress counts**: one foundation crane at Todo-only sites; `1 + ceil(sqrt(active))`
at active sites, capped at six; zero when all cards are Done. A large but unstarted
backlog is not drawn as a busy build. Blocked sites carry restricted-access
status; Done retires cranes, but does not independently prove deployment. These
are visual planning proxies, not workforce, monetary, effort, or completion
measurements. Construction scaffolds, signs, route gates and the ship are generated
locally; explicitly matched project campuses also load reviewed local ENS artwork from
the existing identity registry. No private identities or arbitrary remote images
are inferred. Failed artwork retains a project sign and surfaces a notice.

The flight scene renders on demand, at up to 12fps for illustrative signals and
at no more than 30fps while moving. It
stops when inactive/hidden or paused, clears held keys on focus loss, and respects
reduced motion. Switching back to another office tab deactivates the flight
renderer. No weapons, scores, rewards, wallet actions, or project writes are added.

### Today's flight: explainable daily route

`js/todays-flight.js` derives a small, read-only route from the privacy-filtered
snapshot selection. It uses explicit **In Progress** status for active work,
explicit **Ready for review / Review ready** status (or **Review status: Ready /
Ready for review**) for review suggestions, and explicit **Blocked** status or
open **Decision** cards for blockers/decisions. A blocked card does not, by itself,
establish which decision is needed. A PR link, body prose, Horizon or planning
date never proves review readiness, deployment, or priority.

A next-task suggestion requires **Todo** and a complete Dependencies field:
either exactly `None` / `No dependencies` (optional terminal punctuation), or
an unambiguous list of item IDs, exact titles, exact source URLs or milestone IDs
such as `M1; M2`, all explicitly **Done**. Optional `Requires:` / `Depends on:`
prefixes are accepted. Missing records, mixed prose, arrows, ambiguous aliases,
unfinished prerequisites and withheld dependencies cannot establish eligibility.
Done is a planning status, not deployment evidence. Unknown dependencies remain
unknown, including when a prerequisite is outside the current selection.

The pure `todaysFlight(items, { maxPerGroup: 3 })` export returns `groups`, bounded
`stops`, dependency-unknown/waiting counts, and excluded-duplicate-ID count. Each
stop includes a stable ID, source `item`, `itemId`, construction `destinationId`,
`why`, field `evidence`, and dependency assessment. Each group reports its total
and omitted count. The limit is clamped to 1–5 per group; stable source IDs break
ties, not inferred importance. No current date, deadline, live GitHub check,
project status change or GitHub write is invented.

Optional `js/todays-flight-ui.js` exports
`mount({ container, items, onDestination, onItem, maxPerGroup })`, returning
`{ update(items), destroy() }`. Load `css/todays-flight.css` and supply an isolated
container. `onDestination(siteId)` navigates the existing construction route;
`onItem(item)` opens the existing source-card panel. Call `update` when the
public snapshot selection changes. The panel uses plain-text DOM rendering,
keyboard-native buttons, no animation and no network or wallet actions; empty
groups explain the missing evidence.
### Docking and changes since the previous publication

The standalone `js/planning-dock.js` module is ready for the flight controller to
mount; it does not change the existing page or scene itself. Optionally load
`css/planning-dock.css` for bounded scrolling, compact disclosure rows and focus
styles. It uses no dependencies, storage, network requests or project writes.

```js
import { mountPlanningDock } from './js/planning-dock.js';
import { compareSnapshots, isPublishedSnapshot } from './js/planning-changes.js';

const dock = mountPlanningDock({
  container, site, items: current.items, previous, current, onItem: openDetail,
});
dock.update({ site: nextSite, items: nextCurrent.items, previous: nextPrevious, current: nextCurrent });
// When leaving the flight UI permanently:
dock.destroy();
```

`site` uses the existing `constructionSites()` shape: `{ id, title, type, items }`.
Membership is by stable ID, with card content always re-read from `current.items`,
not stale site objects. `items` is a fallback membership list only when `site.items`
is absent. `onItem(item)` receives the current source card. `update()` merges
provided options; pass `previous: null` to reset the comparison. `destroy()`
removes its click listener, markup and held options. Pure
`renderPlanningDock(options)` returns the same escaped HTML for testing.

`isPublishedSnapshot(snapshot)` validates schema version 1, a parseable publication
date, unique nonempty stable IDs, titles and string/string-array field values.
`compareSnapshots(previous, current)` is pure and returns `kind`:
`first-observation`, `unavailable`, or `compared`; `changed` is `null` when no
comparison is possible. Successful comparisons expose sorted `added`, `removed`,
`updated`, `newlyBlocked`, `completed` ID arrays, `statusChanges` entries
`{id, from, to}`, and `dateShifts` entries `{id, field, from, to}` for Start/Target.
`updated` includes every observably modified existing card, including status/date
changes; it is not a disjoint count. Additions already marked Done/Blocked remain
additions, not fabricated transitions. Array/field/item order and export-time-only
refreshes do not count as card changes. Source prose edits count as updates, never
as dependency satisfaction or completion evidence.

The host owns **in-memory-only** `previous`/`current` references. Start with
`previous = null`; after a distinct valid publication, rotate `previous = current`
before adopting the new current snapshot. Do not rotate on an identical poll, a
failed fetch, invalid/incomplete data, a different project URL or an older export.
Validate both the transport response and completeness before adopting a snapshot:
the structural validator cannot prove that an exporter fetched every page.
Keep the existing dock/baseline on failure; pass invalid data only to display an
explicit unavailable state. Reload clears this baseline: the first observation
is explicitly **not** “nothing changed.” No full private/public snapshots, tokens
or diff results should be persisted to browser storage.

Dock counts and callbacks refer to actual site cards, not inferred tasks.
Workstream yards disclose each card's source Outcome, notes/evidence,
Dependencies and Crossovers instead of inventing a shared finish line.
Long source notes and relation text are collapsed; remaining cards are listed
separately from Done cards. Summaries are project-wide with site-specific transition
details; removed workstream cards use previous explicit Workstream membership,
without recovering previous titles. Private/body-redacted cards expose no notes,
Outcome, relation fields or links. Explicit canonical HTTPS GitHub repository,
issue/PR and project references are linked; arbitrary queries/fragments are
removed (only the exporter draft-card selector is preserved). No repository is
guessed from a bare name or `#number`. A source card marked Done, a changed export,
and a deployment independently verified are three different things.
### Version-mint galleries and legacy checkpoints

Receipt-backed editions appear beside their own project buildings as two-sided
collectible displays and in sidepanels as front/back artwork with **View / buy**
buttons. Click a 3D card, its BUY sign or a sidepanel button to pause flight and open
the native in-map purchase dialog, including in fullscreen. Flip the art and review
the edition, token, listing, price and gas notice without leaving this page.
Opening a card makes only public Base reads; it never connects or prompts a wallet.
Keyboard, mobile, reduced-motion and 2D users use the same sidepanel buttons.

Choose a **Qty** (1 up to the editions left in both the listing and the escrow);
the button shows the exact total, for example **◇ Buy 3 · 30 USDC + gas**, and one
press buys them all. It uses the existing header-selected EIP-6963/injected wallet session,
connecting only if needed, and explicitly switches/adds Base if required.
`js/supporter-checkout.js` checks the listing's exact project token, approved
NFT/escrow, pause state, stock for that Qty, per-edition price, balance and allowance.
Only an exact price × Qty approval is requested when needed, followed by a separate
wallet purchase confirmation for that Qty (the escrow charges price × Qty). It rechecks account/network/session and listing
after approval and before sending; estimates gas; waits for a successful receipt
and matching escrow `Purchased` event (same Qty and total) before claiming success. No native-ETH
payment, arbitrary contract, unlimited approval, automatic retry, or background
wallet prompt is supported. Gas requires Base ETH. Transaction hashes link to
BaseScan in the dialog. Rejections/errors are explicit; approval does not equal a
purchase. A submitted purchase blocks repeated submission in the current page,
including when its confirmation is uncertain. Inspect the transaction before retrying.
Confirmed approvals remain in place if a later purchase is declined or fails.
The dialog cannot close while a wallet request/confirmation is pending.

Buyable Supporter artwork has a blue/yellow/green glow and slow sparkles, both
beside the buildings and in the sidepanel. The 3D cards gently swivel at rest
and turn a little more on hover, with a pointer cursor; labels and BUY signs
remain still. Sidepanel artwork is also a labeled keyboard/touch purchase button
using the same existing checkout, not a second payment path. Only editions with
approved storefront evidence receive this purchase treatment. Motion off,
reduced-motion preferences and paused flight keep the 3D decoration static;
the sidepanel respects Motion off and reduced-motion preferences while retaining
its static glow and visible focus outline. The 3D effect adds one small canvas
halo and one colored line-sparkle batch per edition, without bloom, extra lights,
dependencies or a faster render loop. It reuses the billboard/raycast and
checkout surfaces in `js/construction-scene.js` and `js/version-mints.js` at
`f92712d`. Run `scripts/verify-supporter-affordance.mjs` with `OFFICE_URL` and
`PLAYWRIGHT_MODULE` to check all observed buyable cards, hover, motion gates,
unchanged checkout targets, keyboard and narrow touch layouts.

The public observer binds `supporter-minted.json` verification (Head/Market), or
widget `supporter-listing-evidence.json` protocol evidence plus
`supporter-release.json`, to the same repository/version, metadata, NFT, token and
mint transaction. Only the approved Base NFT/escrow, 10 USDC standard and reviewed
Head/Market checkout routes are accepted. Front/back URLs name exact published
release assets. Missing/mismatched listing evidence withholds checkout and reports
the error while retaining the minted floor. Existing snapshots without storefronts
remain supported. Failed artwork retains labeled signs and links with a notice.
Published evidence is not current inventory or a fresh chain audit: the in-map
checkout reads current Base state and fails closed on RPC/listing errors.
Transient GitHub failure labels retained public observations; nothing implies a
currently available sale. At most 20 observed release editions are displayed.

Reuse decision: adapt `DecentHead/js/supporter-purchase.js` and
`scripts/supporter-protocol.mjs` at `8542720354a8eb1fb619ff7d57c23982b3b42d35`
for purchase-route/contract checks, plus `js/components/Header/AboutModal.js`
for the existing USDC approval/purchase flow and `js/wallet-logic.js` for explicit
chain switching. These Apache-2.0 implementations are adapted to the Office's
lightweight DecentHead adapter rather than importing a second header, config
singleton, wallet connection or donor modal. Account/network guards, live pause
checks, exact edition validation and confirmed purchase-event checks are added
at the receiving boundary. Adapt the two-sided card shape in
`DecentMarket/js/supporter-display.mjs` at
`8dc6c7043ac22f59462ae0973d9b965a7b5c07eb`. No new runtime dependency or
shared package is introduced; the Office's pinned ethers import is reused.
Donor worktrees are not edited. Display original edition art with
The Jolly LaMa / A Decent Agency attribution and source/license links. The Canopy
public capability map was consulted; current donor releases/listing receipts are
the integration evidence, not old release prose. Receiving acceptance is covered
by `tests/version-mints.test.js`, `tests/supporter-checkout.test.js`,
`scripts/verify-version-mints.mjs` and `scripts/verify-supporter-checkout.mjs`.
The checkout browser suite uses real ethers with mocked RPC/wallet responses;
it does not spend funds. Run with existing Playwright/ethers installations using
`PLAYWRIGHT_MODULE` and `ETHERS_MODULE` when they are outside this dependency-free
repo. A real MetaMask-signed purchase remains a separate user-approved action.

GitHub release downloads do not permit cross-origin WebGL textures. During Pages
assembly, `node scripts/cache-mint-art.mjs "$PWD/_site/data/mint-art"` downloads
only these validated public PNGs, checks each release-published SHA-256 and serves
them same-origin under checksum filenames. A bad/missing asset fails deployment
rather than substituting unrelated artwork; the previous Pages deployment remains.
For local preview, run `node scripts/cache-mint-art.mjs` after refreshing progress.
The generated `data/mint-art/` directory is ignored, not committed or a new catalog.

The older milestone road gates are labeled **legacy checkpoints** in 3D,
destination selection and sidepanels. Their current source statuses and tentative
dates remain unchanged; they are not project completion scores. This iteration
does not change GitHub milestone acceptance, statuses or planning windows.

### Project identity signs

`js/site-identities.js` exports pure, offline `itemIdentity(item)`,
`siteIdentity(site)` and `isSafeArtworkUrl(url)` helpers. These are integration
building blocks; importing them does not change the flight scene or load images.
The result contains `{ kind, label, projects, artwork, fallback }`; each project
also includes `repositoryUrl`, `association`, `associationEvidence`, and artwork
provenance (pinned revision, source/evidence/license URLs, credit, verification date).
`fallback` supplies a distinct monogram/color for locally drawn wayfinding,
**not an official project logo**.

Only exact public repository references and five reviewed portfolio item IDs
**with their explicit repository links still present** establish identity.
Titles, workstream names, dependency mentions and ENS names do not. Private or
body-redacted items fail closed. Unknown repositories stay unbranded. A milestone
is always an `MS` route gate; a workstream yard has no primary project logo,
even when only one member has an identified repository. `projects` describes
explicitly linked members, not ownership of the whole yard. A caller-created
`type: 'repository'` site receives primary artwork only when every member
explicitly resolves to the same public repository.

Reviewed public sources on **2026-10-23**:

| Project | Pinned project-owned asset | Identity evidence |
| --- | --- | --- |
| [Canopy](https://github.com/TheJollyLaMa/DecentCanopy) | `assets/decentcanopy-ens-avatar.jpg` at `9a8777e8` | Project-owned ENS identity artwork |
| [Busking](https://github.com/TheJollyLaMa/DecentBusking) | `img/hat.svg` at `7c3658a2` | Repository `index.html` favicon; platform emoji appearance varies |
| [BigNuten](https://github.com/TheJollyLaMa/BigNuten_Vanilla) | `img/BigNuten.png` at `8eb8d131` | Repository `index.html` favicon / “BigNuten Logo” |
| [Head](https://github.com/TheJollyLaMa/DecentHead) | `img/ens/head-avatar.png` at `3b2a72f7` | Public artwork commit [`9aa196ca`](https://github.com/TheJollyLaMa/DecentHead/commit/9aa196caf305588b9a677fb1b6dc7db784fdb932), Supporter-front adaptation |
| [Market](https://github.com/TheJollyLaMa/DecentMarket) | `img/ens/market-avatar.png` at `76afe749` | Repository `data/market-ens.json`; **prepared, not proof of published ENS** |

Each source README licenses artwork under **CC BY 4.0**; credit **The Jolly LaMa /
A Decent Agency**, retain the source and license links, and indicate modifications.
No images are bundled or altered here. Metadata uses full immutable commit URLs;
never substitute a GitHub owner's avatar or a third-party service logo.

Optional accessible panel: import `mountSiteIdentity` from
`js/site-identities-ui.js` and include `css/site-identities.css`. Call
`const panel = mountSiteIdentity(container, site)` (inactive, no image requests),
then `panel.update(selectedSite, { active: true })` **only for a selected/nearby
site**. It creates at most three lazy images, with source/license credit and local
badges retained on failure. `panel.update(site)` disables image rendering;
`panel.destroy()` removes the panel. Use a bounded number of mounted panels,
not one per library card. Remote images require connectivity and may fail under
CSP/offline hosting; metadata and local badges still work. No automatic ENS,
wallet, GitHub API, image fetch or global observer runs on import.

For 3D integration, draw `fallback.monogram`/`color` as immediate local sign
textures. Give milestone gates a distinct silhouette and `MS` label. Keep yard
names primary, with a small row of member project badges, never a guessed yard
owner. The highway loads at most five reviewed project-campus artwork textures
per scene publication; it never loads images per board card or arbitrary future
district. Dispose replaced textures and retain fallback on CORS/load failure.
Expose provenance/credit in the selected-site panel; artwork is identity
wayfinding, not evidence of integration, deployment, funding or endorsement.

## Snapshot sync and privacy

### Combined landing experience

The 3D city sits directly under the header, with icon tabs, search and the live
sync chip in one bar (hover any icon for its name). The intro, live planning
board, today's flight and the archive chips (◇ Base contracts, 🕰️ Recall,
❤️ Human needs, 📡 Feeds) follow below it. Longer explanations sit behind ⓘ popovers.

The flight tab includes **Today's flight / where attention could help**, a
collapsible, read-only suggestion route. **Go to site** charts the existing
construction destination; **Open source card** opens the normal detail panel.
The current search and Project view selection bound both the route and the
evidence available to resolve prerequisites.

The change summary compares the latest changed publication with its predecessor
observed in this tab. The first load explicitly has no baseline. An unchanged
poll retains the last changed-publication comparison; failed, invalid, older or
wrong-project refreshes do not replace the valid baseline. Reloading resets it.
Neither snapshot is written to localStorage by these features.

At a selected site, expand **Project signs / public artwork** to request up to
three reviewed images, with repository references, artwork sources, credit and
license links. Closing or changing a site returns to local metadata without an
ecosystem-wide image scan. Milestone route signs remain milestones; mixed yards
list explicit public repository references rather than inheriting one logo.

Expand **Dock / finish line, evidence and dependencies** to pause the ship and
read the actual Outcome field, source evidence, remaining cards and quoted
dependencies/crossovers. The dock uses only current validated-publication members,
not stale site details, and does not infer deployment or prerequisite satisfaction.
All original board/roadmap/editor views remain available.

Node **20+**, no dependencies beyond built-in `fetch`:

```sh
GITHUB_TOKEN="$(gh auth token)" node scripts/export-project.mjs
node --test
```

The exporter queries GraphQL directly, paginates project items, preserves the project title/README/views, maps the twelve custom fields (including the Baseline met multi-select), and writes `data/project.json`. It refuses incomplete exports if GitHub reports more than 100 views or field values. Deleted/inaccessible item contents are skipped. It retains the previous snapshot/timestamp if substantive data has not changed; `exportedAt` means the last changed snapshot, **not** the last polling attempt.

### Privacy contract

- Linked issues/PRs use the repository's **`isPrivate`**, never an inferred visibility. Private linked contents publish **only an opaque project-item ID, title, Kind, Status, Start, Target, and a privacy marker**. No body, repository, URL, Outcome, Dependencies or other fields.
- Unlinked `Portfolio: <name>` drafts for **Bean, DeCentMaker / DecentMaker, JacobsLadder26, DuoDuel, DecentCalendar, DecentCanvas, DecentFoot / DecentFooter, TheJokerWillPlay** omit their bodies. A linked repository's explicit visibility takes precedence over this fallback list.
- Other draft Markdown bodies are retained, truncated to 4,000 characters. Public issue/PR bodies are also bounded to 4,000 characters. Private portfolio fields remain visible as requested; the steward should review field values before publishing new project content.
- Raw GraphQL responses and credentials are never written to disk or logged. The browser does not authenticate to the steward's project. This is an intentional **public projection of private planning data**: review the resulting snapshot before merging, and extend the private-name list when the inventory changes. Project README and titles are public by design.

### Scheduled refresh

`.github/workflows/sync-project.yml` runs hourly (at minute 17), when an observed repository sends a `repo-changed` dispatch (see *Automatic updates*), or with **Run workflow**. GitHub can delay schedules. Without the project credential it emits a notice and skips the private board export, while the public repository observer still runs using the workflow token. A failed board export is reported separately and does not block public observation. It tests the result and commits **only** changed `data/project.json` and `data/progress.json`, using `GITHUB_TOKEN`'s `contents: write` for the commit, and includes the Copilot co-author trailer. Public collection checks visibility first; an unconfirmed or private repository has its old details withheld. Other API errors retain confirmed-public observations with an explicit unavailable label.

The browser checks that published snapshot every five minutes while visible,
on return to the tab, or with **Refresh plan**. Sites, dates, crane counts and card
lists rebuild only when the snapshot changes, preserving the selected site by ID
when possible. Search and exported GitHub Project-view filters also apply to the
flight. The header separates the last changed export from the browser's check
time; its freshness tooltip explains old exports. Failed refreshes explicitly
retain the previous snapshot and never infer new progress. This is dynamic,
privacy-filtered publishing, **not** live private-project access or a guarantee
that a GitHub schedule runs on time. Both export commits and deployment run the
Node tests before publishing.

The steward must:

1. Create a **classic personal access token** with **`read:project`**, belonging to an account with read access to the private org project. Authorize it for the org's SSO if required. Access to linked private-repository contents can require additional repository permissions; the exporter still strips their details. Do not grant extra scopes unless needed.
2. Add it as the repository Actions secret **`PROJECT_READ_TOKEN`**. Never put it in a file, public variable, workflow YAML, browser, or commit. Use an expiry and rotate it.
3. GitHub Pages uses **Source: GitHub Actions**. `deploy-pages.yml` publishes on every push to `main` and after each successful project sync, so refreshed snapshots go live (bot pushes alone do not trigger Pages builds). Branch protection that disallows bot pushes may require a different, PR-based sync policy.

## Make your own map · house your own data

The editor supports title/kind/color/notes, adding/editing/deleting nodes, linking/unlinking, and dragging nodes on the 3D XY plane. It stores a single versioned map under `decent-office-map-v1` in this site's **localStorage**. The Agency board is read-only and is never changed by visitor edits. There is no application backend, telemetry, upload proxy, or agency storage service.

**We never receive your map.** The hosting provider sees ordinary page requests; CDNs see asset requests; the services you explicitly choose see those requests. Browser storage is origin-specific, may be unavailable in private mode, can be cleared, and is not a backup. Storage failures are surfaced; download JSON to keep a copy. There is no multi-tab conflict resolution, undo or collaborative editing.

Housing options in the header's **IPFS** button / editor's **House your data** panel:

1. **Download JSON:** portable `{schemaVersion: 1, nodes: [...], links: [...]}`; import validates and replaces the current map after confirmation. Unknown properties are discarded. Max 500 nodes, 2,000 links, 16 MB imported JSON, 4,000 note characters per node. Imported positions are clamped to a bounded plane.
2. **Your local IPFS Desktop / Kubo:** `POST http://127.0.0.1:5001/api/v0/add?pin=true`, multipart file, pinned on your own node. Keep the API loopback-only. Add the **exact** site origin to `API.HTTPHeaders.Access-Control-Allow-Origin`, allow POST/OPTIONS as needed, then restart Kubo; do not use `*`, expose port 5001 publicly, or disable browser security. HTTPS-to-loopback/local-network browser restrictions and local node availability may prevent this; JSON download and your own pinning tools always remain options.
3. **Your Pinata account:** the JWT is held only in the password field/in-flight request memory, sent directly to `https://api.pinata.cloud/pinning/pinFileToIPFS`, and cleared immediately on use or panel close. It is never put in browser storage. Pinata account permissions, quotas and billing are yours. No agency pinning account is used.
4. **Public CID:** validated CID loaded directly through `https://ipfs.io/ipfs/<CID>` with a bounded JSON stream and timeout. The gateway sees your request and may be unavailable/rate-limited. Opening a map prompts before replacing your current map.
5. **Your GitHub Project:** paste an org/user project URL and your own token. Requests go directly to `https://api.github.com/graphql`, using **the same exporter and privacy filter** as Node. The token is session memory only and cleared after use or panel close. The sanitized snapshot becomes editable nodes with notes/field summaries, not a live two-way GitHub sync. It never changes or publishes to the steward's project. Imported project edges are not automatically inferred in the editor; add your own links.

**IPFS publication is public and immutable.** Pinning prompts for confirmation. Review everything before publishing; never pin credentials, secrets, or private personal data. Our infrastructure does not enforce retention or delete copies held elsewhere. Wallet connection is optional and unrelated to storage or pinning permissions.

### Verification

`node --test` covers private repository redaction, all private portfolio aliases, draft truncation, multi-select fields, pagination, Markdown escaping/protocol restrictions, view filters, relationships, validation, and storage round trips.

For optional browser acceptance tests, serve the site as above and use an **already installed Playwright** (Chromium). Playwright is a development-only tool, not a site dependency:

```sh
OFFICE_URL=http://localhost:8000/ \
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs \
SCREENSHOT_DIR=office-shots \
node scripts/verify-browser.mjs
```

The helper exercises each real-data 3D/2D view; hover/click; filters/pagination; local CRUD, dragging, linking, import/export, reload persistence; credential clearing; EIP-6963/fallback wallets with no RPC before a click; mocked Kubo, Pinata, public gateway and GitHub integrations; reduced motion; mobile overflow; failed CDN fallback; and an IPFS-style path prefix. No real wallet signature, remote pin, private project import, or external publication is performed by the tests. A successful mock does not prove your node/account/network configuration works.

## File map

- `index.html`, `favicon.svg`, `css/office.css` — static shell and responsive Decent construction-site styling.
- `js/decent-head/head.{js,css}` — swappable header, About/IPFS entry points, wallet discovery.
- `js/main.js` — tabs, accessible list/details, local editor and housing interactions.
- `js/scene.js` — pinned Three.js scene, controls, spatial views, picking and dragging.
- `js/construction-scene.js`, `js/construction-model.js` — bounded ship flight, source-derived construction sites and crane/workload rules.
- `js/project-campus.js`, `js/campus-details.js`, `js/campus-buildings.js` — explicit public repository grouping, receipt-backed version floors, distinctive architecture and source-backed disclosures.
- `js/project-briefs.js` — compact side-panel briefs (purpose, state, links, Supporter slot) for DecentBaskets and DecentAirdrop.
- `js/canopy-city.js` — data-driven top-down city of an agency-map registry, shown on DecentCanopy's roof.
- `js/campus-graph.js`, `js/campus-plan.js`, `js/canopy-registry.js` — typed Canopy/board connections and the same-data 2D site/job plan.
- `js/progress-feed.js`, `scripts/sync-progress.mjs`, `data/progress.json` — bounded public GitHub observation, validation and approved integration paths.
- `js/city-connections.js`, `scripts/sync-city-connections.mjs`, `data/city-connections.json` — hourly public people, contract and live-issue feed.
- `js/city-layer-ui.js`, `js/canopy-neighborhoods.js`, `js/city-lines.js` — Decent City islands, cards, people lines and the contract layer.
- `js/live-board.js`, `css/landing.css` — the landing's live planning board and compact layout.
- `js/model.js` — view filters, color semantics, date and relationship parsing.
- `js/markdown.js` — HTML-escaped, small Markdown subset (no raw HTML/images).
- `js/editor.js` — versioned map validation/storage, import/export.
- `js/project.js`, `scripts/export-project.mjs` — shared GraphQL exporter/privacy boundary and Node entry point.
- `data/project.json` — the real public project snapshot.
- `.github/workflows/sync-project.yml` — hourly/dispatched/manual public observation and optional private-board snapshot sync.
- `.github/workflows/notify-planning-office.yml`, `templates/notify-planning-office.yml` — reusable notifier and the caller each observed repository installs.
- `tests/*.test.js`, `scripts/verify-browser.mjs`, `scripts/verify-flight.mjs`, `scripts/verify-highway.mjs`, `scripts/verify-observatory.mjs` — focused unit/acceptance checks.
- `.nojekyll`, `package.json`, `LICENSE`, `NOTICE`, `README.md` — publishing, metadata and documentation.

Run `npm test` for the dependency-free unit/privacy suite. For optional browser
acceptance, serve this checkout, set `OFFICE_URL`, `SCREENSHOT_DIR` and
`PLAYWRIGHT_MODULE` to an existing Playwright installation, then run
`node scripts/verify-observatory.mjs`, `node scripts/verify-highway.mjs`, `node scripts/verify-flight.mjs` and
`node scripts/verify-browser.mjs` **sequentially**
to avoid competing headless WebGL contexts. The flight helper checks real snapshot
coverage, steering frame bounds, pause, dynamic published-snapshot changes and
failure retention, all original tabs, reduced motion and 375/320px touch layouts.
The highway helper checks six landmarks, visible release-sign updates, explicit
unavailable states and older/malformed/failed activity-publication retention.

## License and credits

[Apache License 2.0](./LICENSE). See [NOTICE](./NOTICE).

Copyright 2026 **The Jolly LaMa / A Decent Agency**. Header visual language adapted from the DecentCanopy family; this is a small independent adapter, not a vendored DecentHead release. Three.js/OrbitControls and ethers are MIT-licensed third-party libraries loaded from jsDelivr; DM Sans and Space Grotesk are SIL Open Font License fonts served by Google Fonts. Their respective licenses remain applicable. No third-party library code is vendored into this repository.


## Link previews

Public entry pages include static Open Graph and Twitter large-image metadata,
with an absolute HTTPS image URL. The 1200 x 630 JPEG at
`assets/social-preview.jpg` previews this public website without a connected wallet.
Keep the image in the deployed artifact when changing the build. After updating
it, check the raw HTML and image response as a crawler; Discord and other services
may cache earlier previews. ENS/IPFS snapshots need a separate site publication;
metadata alone does not update an existing immutable snapshot.
