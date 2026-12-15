#!/usr/bin/env bash
# Starts the mocks and the app in the background, then returns (proto-build §4).
set -euo pipefail
cd "$(dirname "$0")/.."
port="$(node -e 'try { console.log(require("./.devcontainer/devcontainer.json").forwardPorts[0]) } catch { console.log(3000) }')"
mkdir -p .scratch
docker compose up -d --wait
[ -f app/.env ] || cp app/.env.example app/.env
[ -x node_modules/.bin/next ] || yarn install --frozen-lockfile --non-interactive
if curl -fsS -o /dev/null --max-time 3 "http://localhost:$port"; then
  echo "the app already answers on port $port"
  exit 0
fi
node - "$port" <<'JS'
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const log = fs.openSync('.scratch/app.log', 'w');
const port = process.argv[2];
const { CODESPACE_NAME, GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN } = process.env;
const origin = CODESPACE_NAME && GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN
  ? `${CODESPACE_NAME}-${port}.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}`
  : undefined;
const child = spawn('yarn', ['--cwd', 'app', 'dev', '--hostname', '0.0.0.0', '--port', port], {
  detached: true,
  stdio: ['ignore', log, log],
  env: { ...process.env, DEMO_DEV_ORIGIN: origin },
});
child.unref();
fs.closeSync(log);
JS
for _ in $(seq 60); do
  curl -fsS -o /dev/null --max-time 3 "http://localhost:$port" && { echo "the app answers on port $port"; exit 0; }
  sleep 2
done
echo "the app did not answer on port $port: see .scratch/app.log" >&2
exit 1
