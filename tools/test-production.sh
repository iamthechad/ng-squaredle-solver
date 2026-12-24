#!/usr/bin/env bash
set -euo pipefail

site=dist/apps/solver
for file in index.html site.webmanifest ngsw.json ngsw-worker.js; do
  test -s "$site/$file" || { echo "Missing $site/$file"; exit 1; }
done
grep -Fq '<base href="/squaredle-solver/">' "$site/index.html"
node -e '
  const fs = require("node:fs");
  const scripts = [...fs.readFileSync("dist/apps/solver/index.html", "utf8").matchAll(/<script[^>]+src="([^"]+)"/g)];
  if (!scripts.length) throw Error("No scripts in index");
  for (const [, src] of scripts) {
    if (!fs.statSync("dist/apps/solver/" + src).size) throw Error("Empty script " + src);
  }
'

root=$(mktemp -d)
ln -s "$PWD/$site" "$root/squaredle-solver"
python3 -m http.server 4173 --bind 127.0.0.1 --directory "$root" &
server=$!
trap 'kill "$server" 2>/dev/null || true; unlink "$root/squaredle-solver"; rmdir "$root"' EXIT
curl --fail --silent --show-error --retry 5 --retry-connrefused --retry-delay 1 http://127.0.0.1:4173/squaredle-solver/ -o /dev/null
kill -0 "$server"
node_modules/.bin/cypress run --project apps/solver-e2e --config baseUrl=http://127.0.0.1:4173/squaredle-solver/
