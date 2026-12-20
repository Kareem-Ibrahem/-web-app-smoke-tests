import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/index.html', ['index.html', 'text/html']],
  ['/smoke.html', ['smoke.html', 'text/html']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/style.css', ['style.css', 'text/css']],
]);
const server = createServer(async (req, res) => {
  const asset = assets.get((req.url ?? '/').split('?')[0]);
  if (!asset) { res.writeHead(404).end(); return; }
  try {
    const data = await readFile(new URL(asset[0], import.meta.url));
    res.writeHead(200, {'Content-Type': asset[1] + '; charset=utf-8'}).end(data);
  } catch {
    res.writeHead(500).end();
  }
});
const profile = await mkdtemp(join(tmpdir(), 'chat-desk-smoke-'));
try {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const url = 'http://127.0.0.1:' + server.address().port + '/smoke.html';
  const args = ['--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--dump-dom', '--virtual-time-budget=5000',
    '--user-data-dir=' + profile, url];
  const browser = spawn(process.env.CHROMIUM_PATH || 'chromium', args);
  let page = '', stderr = '';
  browser.stdout.setEncoding('utf8').on('data', chunk => page += chunk);
  browser.stderr.setEncoding('utf8').on('data', chunk => stderr += chunk);
  const timer = setTimeout(() => browser.kill(), 25000);
  try {
    const code = await new Promise((resolve, reject) => {
      browser.once('error', reject);
      browser.once('close', resolve);
    });
    for (const match of page.matchAll(/<li>(PASS: .*?|FAIL: .*?)<\/li>/g)) console.log(match[1]);
    if (code !== 0 || !page.includes('<p id="status">PASS: 7/7 tests</p>')) {
      throw new Error('Smoke suite did not pass. ' + (stderr.trim().split('\n').at(-1) || 'Inspect smoke.html in a browser.'));
    }
    console.log('PASS: 7/7 smoke tests in Chromium.');
  } finally { clearTimeout(timer); }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  server.close();
  await rm(profile, {recursive: true, force: true, maxRetries: 3, retryDelay: 200});
}
