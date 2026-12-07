import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE_SPRINT, renderBaseSprint, renderSprintBrief, sprintSignText, basescan } from '../js/base-sprint.js';
import { REPOSITORIES } from '../js/progress-feed.js';

test('sprint panel links every verified Base contract and marks scaffold work as not live', () => {
  const html = renderBaseSprint();
  for (const contract of BASE_SPRINT.contracts) {
    assert.match(contract.address, /^0x[0-9a-fA-F]{40}$/);
    assert.ok(html.includes(`href="${basescan(contract.address)}"`));
    assert.ok(html.includes(`https://repo.sourcify.dev/8453/${contract.address}`));
    assert.ok(contract.repositories.every(repository => REPOSITORIES.includes(repository)), contract.name);
  }
  assert.equal((html.match(/NOT LIVE/g) || []).length, BASE_SPRINT.inProgress.length);
  assert.ok(BASE_SPRINT.inProgress.every(entry => REPOSITORIES.includes(entry.repository)));
  assert.doesNotMatch(html, /href="(?:null|undefined)"/);
});

test('campus side panels and roof signs show only the sprint work for that repository', () => {
  const escrow = renderSprintBrief('TheJollyLaMa/DecentEscrow');
  assert.match(escrow, /0xe693Df57DF02a037eD462BF6d3cc225067235eD7/);
  assert.match(escrow, /decentagency\.eth/);
  assert.doesNotMatch(escrow, /0x71b6D4E7/);
  assert.match(renderSprintBrief('TheJollyLaMa/DecentMarket'), /One collection, no migration/);
  assert.equal(renderSprintBrief('TheJollyLaMa/JollySandbox'), '');
  assert.equal(sprintSignText('TheJollyLaMa/DLang'), 'BASE 8453 / OMMM V1 + 2 POOLS LIVE / VERIFIED');
  assert.equal(sprintSignText('TheJollyLaMa/DecentHead'), 'BASE 8453 / USES OMMM V1');
  assert.match(sprintSignText('TheJollyLaMa/ArtFi'), /DEPLOYING/);
  assert.equal(sprintSignText('TheJollyLaMa/JollySandbox'), '');
});

test('merged creator work no longer appears as draft or falsely becomes a verified deployment', () => {
  const canopy = renderSprintBrief('TheJollyLaMa/DecentCanopy');
  assert.match(canopy, /MERGED SOURCE \/ ACCEPTANCE SEPARATE/);
  assert.match(canopy, /DecentCanopy\/pull\/95/);
  assert.doesNotMatch(canopy, /DRAFT PR|No public PR yet|LIVE ON BASE/);
  assert.match(sprintSignText('TheJollyLaMa/DecentCanopy'), /MERGED SOURCE/);
  assert.match(renderSprintBrief('TheJollyLaMa/ArtFi'), /DEPLOYING \/ NOT LIVE/);
});
