// Generates TypeScript types for the backend API from each service's OpenAPI document
//. Run with the backend stack up: `npm run api:types`.
// Source: <origin>/api/v1/docs/<service>/openapi.json, origin from API_ORIGIN or
// API_ORIGIN (default http://localhost). Output: src/lib/schema/<service>.ts.
// openapi-typescript is run through npx at a pinned version: its peer range does not
// include TypeScript 6 yet.
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

const SERVICES = ['utilizadores', 'atividades', 'comunidade', 'impacto', 'notificacoes'];
const VERSION = '7.13.0';

function origin() {
  if (process.env.API_ORIGIN) return process.env.API_ORIGIN;
  if (existsSync('.env')) {
    const m = readFileSync('.env', 'utf8').match(/^API_ORIGIN=(.+)$/m);
    if (m) return m[1].trim();
  }
  return 'http://localhost';
}

const base = origin()
  .replace(/\/+$/, '')
  .replace(/\/api\/v1$/, '');
for (const svc of SERVICES) {
  const url = `${base}/api/v1/docs/${svc}/openapi.json`;
  const out = `src/lib/schema/${svc}.ts`;
  console.log(`${svc}: ${url}`);
  execFileSync('npx', ['-y', `openapi-typescript@${VERSION}`, url, '-o', out], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
}
