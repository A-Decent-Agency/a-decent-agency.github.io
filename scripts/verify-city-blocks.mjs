import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function checkLabels(page) {
  await page.waitForFunction(() => {
    const canvas = document.querySelector('canvas');
    return canvas.width === Math.floor(canvas.clientWidth * Math.min(devicePixelRatio, 1.75));
  });
  const collisions = await page.evaluate(() => {
    const nodes = [...document.querySelectorAll('#labels > div,nav')].filter(n => getComputedStyle(n).visibility === 'visible');
    const issues = [];
    for (const [i, node] of nodes.entries()) {
      const rect = node.getBoundingClientRect();
      if (rect.left < 0 || rect.right > innerWidth) issues.push(`Clipped: ${node.firstChild.ariaLabel}`);
      for (const other of nodes.slice(i+1)) {
        const b = other.getBoundingClientRect();
        if (rect.left < b.right && rect.right > b.left && rect.top < b.bottom && rect.bottom > b.top) {
          issues.push([node.firstChild.ariaLabel, other.firstChild.ariaLabel]);
        }
      }
    }
    return issues;
  });
  assert.deepEqual(collisions, []);
}

async function checkFrontage(page, street, project) {
  // Sample the real camera once, then click the canvas, not the overlay buttons.
  const targets = await page.evaluate(async ({ street, id }) => {
    const T = await import('three');
    const points = [], before = T.Scene.prototype.onAfterRender;
    T.Scene.prototype.onAfterRender = (renderer, scene, camera) => {
      const parent = scene.children.find(n => n.isGroup && n.userData.place?.id === id);
      const rect = renderer.domElement.getBoundingClientRect();
      for (const key of ['project-book', 'street-speaker', 'supporter-stand']) {
        const item = parent.getObjectByName(key);
        if (!item) continue;
        const p = new T.Box3().setFromObject(item).getCenter(new T.Vector3()).project(camera);
        points.push({ key, x: (p.x+1)*rect.width/2+rect.left, y: (1-p.y)*rect.height/2+rect.top });
      }
    };
    try {
      document.querySelectorAll('#labels .sign')[street].click();
    } finally {
      T.Scene.prototype.onAfterRender = before;
    }
    return points;
  }, { street, id: project.id });
  assert.equal(targets.length, project.edition.image ? 3 : 2);
  for (const { key, x, y } of targets) {
    await page.mouse.click(x, y);
    assert.equal(await page.locator('dialog').isVisible(), true, key);
    assert.equal(await page.locator('#title').textContent(), project.name);
    if (key === 'supporter-stand') assert.equal(await page.locator('#edition:focus').count(), 1);
    if (key === 'street-speaker') assert.match(await page.locator('dialog output').textContent(), /No local English voice/);
    await page.locator('dialog form button').click();
  }
}

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1280, height: 860 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    let copied;
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: async text => { copied = text; }, readText: async () => copied
    } });
    Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [] } });
  });
  const url = 'http://127.0.0.1:4187/';
  await page.goto(url);
  await page.waitForSelector('#labels .sign', { timeout: 15000 });
  assert.equal(await page.locator('#motion').getAttribute('aria-pressed'), 'false');
  const { streets, blocks, neighborhoods } = await page.evaluate(async () => (await fetch('/pilot')).json());
  const projects = streets.flatMap(street => street.projects);
  assert.equal(await page.locator('#labels .sign').count(), streets.length);
  assert.equal(await page.locator('#labels .project:visible').count(), projects.length);
  await checkLabels(page);
  for (const project of projects) {
    const block = blocks[project.id];
    await page.getByRole('button', { name: project.name, exact: true }).click();
    assert.equal(await page.locator('#edit').getAttribute('href'), block.editor);
    assert.equal(await page.locator('#website').isVisible(), !!project.website);
    assert.equal(await page.locator('#edition').isVisible(), !!project.edition);
    if (project.edition) assert.equal(await page.locator('#edition').getAttribute('href'), project.edition.receipt);
    assert.equal(new URL(await page.locator('#details').getAttribute('href')).searchParams.get('entity'), project.id);
    assert.equal(await page.locator('#design-error').textContent(), block.starter ? 'Starter design · Try a design to make it yours' : '');
    await page.locator('dialog form button').click();
  }
  const exhibit = projects.find(p => p.edition);
  await checkFrontage(page, streets.findIndex(s => s.projects.includes(exhibit)), exhibit);
  await page.locator('#fit').click();
  const first = projects[0], block = blocks[first.id];
  await page.setViewportSize({ width: 390, height: 844 });
  await checkLabels(page);
  assert.equal(await page.locator('#labels .sign:visible').count(), streets.length);
  await page.getByRole('button', { name: `${streets[0].name} Street` }).click();
  assert.equal(new URL(await page.locator('header a').getAttribute('href')).searchParams.get('entity'), streets[0].id);
  await checkLabels(page);
  await page.getByRole('button', { name: `Try a design · ${first.name}` }).click();
  const source = page.locator('#source');
  assert.equal(await source.inputValue(), block.source);
  assert.equal(await page.locator('#draft-file').getAttribute('href'), block.editor);
  await page.locator('#context').click();
  assert.equal(await page.locator('#context').getAttribute('aria-pressed'), 'true');
  await page.locator('#context').click();
  await page.locator('#studio summary').click();
  await source.fill('{"motif":"custom","evidence":"not allowed"}');
  assert.equal(await page.locator('#save').getAttribute('href'), null);
  assert.equal(await page.locator('#draft-brief').isDisabled(), true);
  assert.match(await page.locator('#studio output').textContent(), /unsupported/);
  await page.locator('#restore').click();
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.locator('#studio summary').click();
  await page.locator('#motif').selectOption('garden');
  await page.locator('#add-part').click();
  await page.locator('#shape').selectOption('column');
  await page.getByLabel('Height', { exact: true }).fill('8');
  await page.getByLabel('Height', { exact: true }).blur();
  const edited = await source.inputValue();
  assert.equal(JSON.parse(edited).motif, 'garden');
  assert.equal(JSON.parse(edited).parts.length, block.design.parts.length + 1);
  assert.equal(JSON.parse(edited).parts.at(-1).shape, 'column');
  assert.equal(JSON.parse(edited).parts.at(-1).size[1], 8);
  await page.locator('#undo').click();
  assert.notEqual(await source.inputValue(), edited);
  await page.locator('#redo').click();
  assert.equal(await source.inputValue(), edited);
  await page.locator('#draft-brief').click();
  const brief = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(brief.includes(block.file) && brief.includes(JSON.stringify(JSON.parse(edited))));
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#save').click()]);
  assert.equal(download.suggestedFilename(), block.file.split('/').pop());
  assert.equal(await readFile(await download.path(), 'utf8'), edited);
  await page.locator('#remove-part').click();
  assert.equal(JSON.parse(await source.inputValue()).parts.length, block.design.parts.length);
  await page.locator('#load-design').setInputFiles(await download.path());
  await page.waitForFunction(text => document.querySelector('#source').value === text, edited);
  await download.delete();
  await page.locator('#load-design').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"url":"bad"}') });
  await page.getByText(/File not imported/).waitFor();
  assert.equal(await source.inputValue(), edited);
  await page.locator('#exit-studio').click();
  await page.reload();
  await page.locator('#preview').click();
  assert.equal(await source.inputValue(), edited);
  await page.locator('#restore').click();
  assert.equal(await source.inputValue(), block.source);
  await page.locator('#exit-studio').click();
  assert.equal(await readFile(new URL(`../${block.file}`, import.meta.url), 'utf8'), block.source);

  const newest = streets.at(-1), hood = neighborhoods[newest.id];
  const designStreet = page.getByRole('button', { name: `Design neighborhood · ${newest.name} Street` });
  await page.locator('#fit').click();
  await page.getByRole('button', { name: `${newest.name} Street` }).click();
  await designStreet.click();
  assert.equal(await page.locator('#hood-file').getAttribute('href'), hood.editor);
  assert.equal(await page.locator('#ground').inputValue(), hood.design.ground);
  await page.locator('#ground').selectOption('island');
  await page.locator('#centerpiece').selectOption('crystal');
  const look = JSON.stringify({ ...hood.design, ground: 'island', centerpiece: 'crystal' }, null, 2) + '\n';
  const [saved] = await Promise.all([page.waitForEvent('download'), page.locator('#hood-save').click()]);
  assert.equal(saved.suggestedFilename(), hood.file.split('/').pop());
  assert.equal(await readFile(await saved.path(), 'utf8'), look);
  await saved.delete();
  await page.locator('#hood-brief').click();
  assert.ok((await page.evaluate(() => navigator.clipboard.readText())).includes(JSON.stringify(JSON.parse(look))));
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#hood').isVisible(), false);
  await page.reload();
  await designStreet.click();
  assert.equal(await page.locator('#ground').inputValue(), 'island');
  await page.locator('#hood-restore').click();
  assert.equal(await page.locator('#ground').inputValue(), hood.design.ground);
  await page.locator('#exit-hood').click();
  assert.equal(await readFile(new URL(`../${hood.file}`, import.meta.url), 'utf8'), hood.source);

  let prior = [];
  for (const count of [1, 4, 7, 10, 20]) {
    await page.goto(`${url}?growth=${count}`);
    await page.getByRole('button', { name: `Lot ${count}`, exact: true }).waitFor();
    assert.equal(await page.locator('#labels .sign').count(), streets.length + 1);
    const locations = await page.locator('#labels button[aria-label^="Lot "]:visible').evaluateAll(nodes =>
      nodes.map(node => {
        const bounds = node.getBoundingClientRect();
        return [Math.round(bounds.x + bounds.width/2), Math.round(bounds.y + bounds.height/2)];
      }));
    assert.equal(locations.length, count);
    assert.deepEqual(locations.slice(0, prior.length), prior);
    prior = locations;
  }
  await page.getByRole('button', { name: 'Lot 20', exact: true }).click();
  assert.equal(await page.locator('#edit').isVisible(), false);
  assert.equal(await page.locator('#details').isVisible(), false);
  assert.equal(new URL(await page.locator('header a').getAttribute('href')).searchParams.has('entity'), false);
  await page.locator('#preview').click();
  assert.equal(await page.locator('#draft-file').getAttribute('href'), null);
  assert.equal(await page.locator('#draft-brief').isVisible(), false);

  await page.route('https://gateway.pinata.cloud/**', route => route.abort());
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto(`${url}?growth=20`);
  await page.locator('#labels .sample').first().waitFor();
  await checkLabels(page);
  assert.equal(await page.locator('#labels .sample:visible').count(), 20);
  await page.goto(url);
  await page.locator('#labels button[title*="unavailable"]').first().waitFor({ state: 'attached' });
  await checkLabels(page);
  assert.equal(await page.locator('#labels .sign:visible').count(), streets.length);
  // Phone overviews keep every street sign; building chips may yield until a street is visited.
  for (const street of streets) {
    await page.locator('#fit').click();
    await page.getByRole('button', { name: `${street.name} Street` }).click();
    await checkLabels(page);
    for (const project of street.projects.slice(0, 3)) {
      assert.ok(await page.getByRole('button', { name: `Try a design · ${project.name}` }).isVisible(), project.name);
    }
  }

  await page.route('https://cdn.jsdelivr.net/**', route => route.abort());
  await page.goto(`${url}?entity=${encodeURIComponent(first.id)}`);
  await page.locator('#directory').waitFor();
  assert.equal(await page.locator('#directory section').count(), streets.length);
  assert.equal(await page.locator('#title').textContent(), first.name);
  assert.equal(await page.locator('#edit').getAttribute('href'), block.editor);
  assert.equal(await page.locator('#preview').isVisible(), false);
  assert.deepEqual(errors, []);
  console.log(`${projects.length} projects; canvas targets, mobile labels, draft recovery, handoff, import/export, neighborhoods, 20 lots and renderer fallback passed.`);
} finally {
  await browser.close();
}
