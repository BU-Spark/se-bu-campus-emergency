import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Without an origin, inspect the Expo export before it reaches the runtime image.
const origin = process.argv[2] ? new URL(process.argv[2]).origin : null;
const scripts = new Set();

async function load(path, type) {
  if (!origin) return readFile(new URL('../dist' + path, import.meta.url), 'utf8');
  const response = await fetch(origin + path, { redirect: 'error', signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, 200, path + ' returned HTTP ' + response.status);
  assert.match(response.headers.get('content-type') ?? '', type, 'Unexpected content type for ' + path);
  return response.text();
}

if (origin) {
  assert.equal((await load('/healthz', /text\/plain/i)).trim(), 'ok');
  console.log('PASS /healthz');
}

for (const name of ['index', 'welcome', 'aeds', 'contacts', 'emergency/[id]']) {
  const route = name === 'index' ? '/' : '/' + name;
  const html = await load(origin ? route : '/' + name + '.html', /text\/html/i);
  assert.match(html, /id="root"/, 'Missing app root on ' + route);
  const sources = [...html.matchAll(/<script\b[^>]*\bsrc="(\/_expo\/static\/js\/[^"]+\.js)"/g)];
  // A missing route may return index.html with HTTP 200. Check its route-specific bundle.
  const prefix = '/' + name.split('/').at(-1) + '-';
  assert(sources.some(([, src]) => decodeURIComponent(src).includes(prefix)), 'Wrong page for ' + route);
  for (const [, src] of sources) scripts.add(src);
  console.log('PASS', route);
}

for (const src of scripts) {
  const js = await load(src, /javascript/i);
  assert(js.trim() && !js.trimStart().startsWith('<'), 'Missing or invalid script ' + src);
}
console.log('PASS', scripts.size, 'JavaScript files');

if (origin) {
  const guide = await load('/emergency/fire', /text\/html/i);
  assert.match(guide, /id="root"/, 'Missing dynamic route fallback');
  const missing = await fetch(origin + '/_expo/static/js/missing-smoke-test.js', {
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(missing.status, 404, 'Missing assets must return 404');
  console.log('PASS guide fallback and missing asset handling');
}
