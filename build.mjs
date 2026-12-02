// Pug pages -> dist/*.html, Sass -> dist/css/style.css, esbuild -> dist/js/main.js, copies img/video.
// `--dev`: watch everything + serve on :3100. Default: minified release build in dist/.
// Layout mirrors a WordPress theme: pug/_layout = header.php+footer.php, pug/sections/* = template-parts.
import pug from 'pug';
import * as esbuild from 'esbuild';
import { cpSync, existsSync, mkdirSync, readdirSync, readFile, readFileSync, rmSync, watch, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';

const dev = process.argv.includes('--dev');
const ASSETS = ['img', 'video'];
const PAGES = () => readdirSync('src/pug').filter((f) => f.endsWith('.pug') && !f.startsWith('_'));

// Page content lives in src/data/*.json (later: WordPress fields), available in Pug as `data.<file>`
const loadData = () => Object.fromEntries(readdirSync('src/data').filter((f) => f.endsWith('.json')).map((f) => [f.replace(/\.json$/, ''), JSON.parse(readFileSync(`src/data/${f}`, 'utf8'))]));

const html = () => {
  let data;
  try { data = loadData(); } catch (e) { return console.error(`data: ${e.message}`); }
  for (const f of PAGES()) {
    // index.pug -> /index.html, contacts.pug -> /contacts/index.html (served as /contacts/, like the live URLs)
    const name = f.replace(/\.pug$/, '');
    const path = name === 'index' ? '/' : `/${name}/`;
    try {
      mkdirSync(`dist${path}`, { recursive: true });
      writeFileSync(`dist${path}index.html`, pug.renderFile(`src/pug/${f}`, { pretty: dev, basedir: 'src/pug', data, path }));
    } catch (e) {
      console.error(e.message);
    }
  }
  console.log('html ✓');
};
const assets = () => {
  try {
    ASSETS.filter((d) => existsSync(`src/${d}`)).forEach((d) => cpSync(`src/${d}`, `dist/${d}`, { recursive: true, filter: (f) => !f.includes('.tmp.') }));
  } catch (e) {
    console.error(e.message); // rapid saves can race the copy; the next save retries
  }
};
const js = { entryPoints: ['src/js/main.js'], bundle: true, format: 'esm', target: 'es2020', outfile: 'dist/js/main.js' };

if (!dev) rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/css', { recursive: true });
html();
assets();

if (dev) {
  spawn('npx sass src/scss/main.scss:dist/css/style.css --no-source-map --watch', { stdio: 'inherit', shell: true });
  await (await esbuild.context({ ...js, sourcemap: true })).watch();
  watch('src', { recursive: true }, (_, f = '') => (/\.(pug|json)$/.test(f) ? html() : ASSETS.some((d) => f.startsWith(d)) && assets()));

  const root = resolve('dist');
  const types = { html: 'text/html', css: 'text/css', js: 'text/javascript', map: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', avif: 'image/avif', webp: 'image/webp', webm: 'video/webm', mp4: 'video/mp4', mov: 'video/quicktime' };
  createServer((req, res) => {
    // Stand-in for the live form endpoint (WordPress will replace it): log the request, answer like the live one
    if (req.method === 'POST' && req.url.startsWith('/ajax_contact_form.php')) {
      let body = '';
      req.on('data', (c) => (body += c));
      return req.on('end', () => {
        console.log(`audit form received (${body.length} bytes)`);
        res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ success: true, message: 'Saved locally (dev server)' }));
      });
    }
    const p = join(root,decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!p.startsWith(root + sep)) return res.writeHead(403).end();
    readFile(p, (e, d) => (e ? res.writeHead(404).end('Not found') : res.writeHead(200, { 'content-type': types[extname(p).slice(1)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(d)));
  }).listen(process.env.PORT || 3100, function () { console.log(`http://localhost:${this.address().port}`); });
} else {
  if (spawnSync('npx sass src/scss/main.scss:dist/css/style.css --no-source-map --style=compressed', { stdio: 'inherit', shell: true }).status) process.exit(1);
  await esbuild.build({ ...js, minify: true });
  console.log('build ✓ dist/ ready');
}
