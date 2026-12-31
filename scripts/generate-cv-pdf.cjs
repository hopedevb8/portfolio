#!/usr/bin/env node
/**
 * Prints the built /cv/ page to static/dinh-hop-cv.pdf.
 * Usage: npm run build && npm run cv:pdf
 * Set CHROME_PATH if Chrome isn't in the usual place.
 */
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, spawn } = require('node:child_process');

const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');
const output = path.join(rootDir, 'static', 'dinh-hop-cv.pdf');
const chrome =
  process.env.CHROME_PATH ||
  [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].find(candidate => fs.existsSync(candidate));

if (!chrome || spawnSync(chrome, ['--version']).status !== 0) {
  console.error('Chrome not found. Set CHROME_PATH to its executable.');
  process.exit(1);
}
if (!fs.existsSync(path.join(publicDir, 'cv', 'index.html'))) {
  console.error('public/cv/index.html is missing. Run "npm run build" first.');
  process.exit(1);
}

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
};
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  let file = path.join(publicDir, pathname);
  if (file.startsWith(publicDir) && fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    file = path.join(file, 'index.html');
  }
  if (!file.startsWith(publicDir) || !fs.existsSync(file)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

server.listen(0, '127.0.0.1', () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-pdf-'));
  const child = spawn(
    chrome,
    [
      '--headless=new',
      '--disable-gpu',
      `--user-data-dir=${profile}`,
      '--no-pdf-header-footer',
      '--virtual-time-budget=8000',
      `--print-to-pdf=${output}`,
      `http://127.0.0.1:${server.address().port}/cv/`,
    ],
    { stdio: 'ignore' },
  );
  const timer = setTimeout(() => child.kill(), 45000);
  child.on('exit', code => {
    clearTimeout(timer);
    server.close();
    fs.rmSync(profile, { recursive: true, force: true });
    console.log(
      code === 0 ? `Wrote ${path.relative(rootDir, output)}` : 'Chrome could not print the page.',
    );
    process.exit(code === 0 ? 0 : 1);
  });
});
