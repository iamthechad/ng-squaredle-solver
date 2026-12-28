import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import cypress from 'cypress';
import { serveSite, validateSite } from './production-site.mjs';

test('rejects incomplete or incorrectly based builds', t => {
  const site = mkdtempSync(join(tmpdir(), 'solver-site-'));
  t.after(() => rmSync(site, { recursive: true, force: true }));
  const write = (name, content) => writeFileSync(join(site, name), content);

  for (const name of ['site.webmanifest', 'ngsw.json', 'ngsw-worker.js']) write(name, 'fixture');
  write('index.html', '<base href="/">');
  assert.throws(() => validateSite(site), /Expected base href/);

  const base = '<base href="/squaredle-solver/">';
  write('index.html', base);
  assert.throws(() => validateSite(site), /No scripts/);

  write('index.html', base + '<script src="main.js"></script>');
  assert.throws(() => validateSite(site), { code: 'ENOENT' });
  write('main.js', '');
  assert.throws(() => validateSite(site), /Invalid production file: main.js/);
});

test('serves the production build under the solver prefix and passes Cypress', async t => {
  const { server, baseUrl } = await serveSite('dist/apps/solver');
  t.after(() => server.close());
  assert.equal((await fetch(new URL('/index.html', baseUrl))).status, 404);
  assert.equal((await fetch(new URL('missing.js', baseUrl))).status, 404);

  const result = await cypress.run({ project: 'apps/solver-e2e', config: { baseUrl } });
  assert.ok(!result.failures, result.message);
  assert.ok(result.totalTests > 0, 'No Cypress tests ran');
  assert.equal(result.totalFailed, 0);
});
