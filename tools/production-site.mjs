import { once } from 'node:events';
import { readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import serveStatic from 'serve-static';

const base = '/squaredle-solver/';

export function validateSite(site) {
  function checkFile(name) {
    const file = statSync(join(site, name));
    if (!file.isFile() || !file.size) throw new Error(`Invalid production file: ${name}`);
  }

  for (const name of ['site.webmanifest', 'ngsw.json', 'ngsw-worker.js']) checkFile(name);
  const index = readFileSync(join(site, 'index.html'), 'utf8');
  if (!index.includes(`<base href="${base}">`)) throw new Error(`Expected base href ${base}`);
  const scripts = [...index.matchAll(/<script[^>]+src="([^"]+)"/g)];
  if (!scripts.length) throw new Error('No scripts in index.html');
  for (const [, src] of scripts) checkFile(src);
}

export async function serveSite(site) {
  validateSite(site);
  const serve = serveStatic(site);
  const server = createServer((request, response) => {
    if (!request.url.startsWith(base)) return response.writeHead(404).end();
    request.url = request.url.slice(base.length - 1);
    serve(request, response, error => response.writeHead(error?.statusCode ?? 404).end());
  });

  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { server, baseUrl: `http://127.0.0.1:${server.address().port}${base}` };
}
