import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { strict as assert } from 'node:assert';

const [directory, mode = '--plan'] = process.argv.slice(2);
assert(directory && ['--plan', '--publish'].includes(mode), 'Expected a site directory and --plan or --publish');
const prefix = 'squaredle-solver/';
const last = ['ngsw-worker.js', 'index.html', 'ngsw.json'];
const files = readdirSync(directory, { recursive: true }).filter(name => {
  const stat = lstatSync(join(directory, name));
  if (stat.isDirectory()) return false;
  assert(stat.isFile() && !name.startsWith('_staging/'), `Unexpected entry: ${name}`);
  return true;
});
for (const name of last) assert(files.includes(name) && lstatSync(join(directory, name)).size, `Missing or empty ${name}`);
const read = name => readFileSync(join(directory, name), 'utf8');
assert(read('index.html').includes(`<base href="/${prefix}">`), 'Unexpected base URL');
const manifest = JSON.parse(read('ngsw.json'));
assert.equal(manifest.index, `/${prefix}index.html`);
assert(manifest.hashTable[manifest.index], 'Missing index in service worker manifest');
for (const path of Object.keys(manifest.hashTable)) {
  assert(path.startsWith('/' + prefix) && files.includes(path.slice(prefix.length + 1)), `Missing asset: ${path}`);
}

if (mode === '--publish') {
  const caller = execFileSync('aws', ['sts', 'get-caller-identity', '--query', 'Arn', '--output', 'text'], { encoding: 'utf8' }).trim();
  assert.equal(caller, `arn:aws:sts::462115143920:assumed-role/GitHubActions-SquaredleSolver-Deploy/publish-${process.env.GITHUB_RUN_ID}`);
}

function aws(...args) {
  if (mode === '--plan') console.log('aws', ...args);
  else execFileSync('aws', args, { stdio: 'inherit' });
}

// Replace mutable files even when their sizes match a previous build. Retain old bundles.
const assets = files.filter(name => !last.includes(name)).sort();
for (const name of [...assets, ...last]) {
  const immutable = /\.[a-f0-9]{16,}\.(js|css)$/.test(name);
  const cache = immutable ? 'public,max-age=31536000,immutable' : 'no-cache';
  aws('s3', 'cp', join(directory, name), `s3://iamthechad.com/${prefix}${name}`, '--cache-control', cache, '--only-show-errors');
}
aws('cloudfront', 'create-invalidation', '--distribution-id', 'EA0PXTPRPLXX4', '--paths', `/${prefix}*`);
