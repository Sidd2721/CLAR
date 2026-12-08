#!/usr/bin/env node
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const FRONTEND_DIR = path.join(ROOT, 'frontend');
const POSTERS_DIR = path.join(FRONTEND_DIR, 'public', 'posters');
const HERO_CANVAS_TSX = path.join(
  FRONTEND_DIR,
  'components',
  'clar',
  'hero-scene-canvas.tsx'
);
const OGL_SRC_DIR = path.join(FRONTEND_DIR, 'node_modules', 'ogl', 'src');

const require = createRequire(path.join(FRONTEND_DIR, 'package.json'));
const { chromium } = require('playwright');
const sharp = require('sharp');
const ts = require('typescript');

const THEMES = [
  'indigo-night',
  'ocean-ink',
  'violet-dusk',
  'graphite-ice',
  'clarity-classic',
];
const MODES = ['dark', 'light'];
const MAX_POSTER_BYTES = 80 * 1024;
const WIDTH = 960;
const HEIGHT = 720;

function parseArgs() {
  const args = process.argv.slice(2);
  let url = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--url' && args[i + 1]) {
      url = args[i + 1];
      i++;
    }
  }
  return { url };
}

function buildTranspiledCanvasModule() {
  const source = fs.readFileSync(HERO_CANVAS_TSX, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      removeComments: false,
    },
  });

  // Rewrite imports so the browser ES module loads directly from our local harness server
  return transpiled.outputText
    .replace(/from\s+['"]react['"]/g, "from '/__stubs/react.js'")
    .replace(/from\s+['"]react\/jsx-runtime['"]/g, "from '/__stubs/jsx-runtime.js'")
    .replace(/from\s+['"]ogl['"]/g, "from '/ogl/index.js'")
    .replace(/from\s+['"]@\/lib\/scheduler['"]/g, "from '/__stubs/scheduler.js'")
    .replace(/from\s+['"]@\/lib\/theme-config['"]/g, "from '/__stubs/empty.js'")
    .replace(/from\s+['"]\.\/hero-scene['"]/g, "from '/__stubs/empty.js'");
}

function startHarnessServer() {
  const canvasModuleJs = buildTranspiledCanvasModule();

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    html, body { margin: 0; padding: 0; width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; background: transparent; }
    canvas { display: block; width: ${WIDTH}px; height: ${HEIGHT}px; }
  </style>
</head>
<body>
  <canvas id="hero-canvas" width="${WIDTH}" height="${HEIGHT}"></canvas>
  <script type="module">
    import { mountHeroWebGLScene } from '/hero-scene-canvas.js';

    const canvas = document.getElementById('hero-canvas');
    const handle = mountHeroWebGLScene(canvas, {
      theme: 'indigo-night',
      mode: 'dark',
      initialTime: 1.55,
    });

    window.__HERO_POSTER__ = {
      ready: Boolean(handle),
      renderCombo(theme, mode) {
        if (!handle) return false;
        handle.updateTheme(theme, mode);
        handle.resize(${WIDTH}, ${HEIGHT}, 1.5);
        handle.setPointer(0.18, -0.14);
        // Advance a few ticks so pointer parallax settles smoothly at a crisp specular pose
        for (let i = 0; i < 18; i++) {
          handle.renderFrame(16.67);
        }
        return true;
      },
    };
  </script>
</body>
</html>`;

  const server = http.createServer((req, res) => {
    const reqPath = (req.url || '/').split('?')[0];

    if (reqPath === '/' || reqPath === '/index.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }

    if (reqPath === '/hero-scene-canvas.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(canvasModuleJs);
      return;
    }

    if (reqPath === '/__stubs/react.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end('export function useEffect() {} export function useRef(v) { return { current: v }; }');
      return;
    }

    if (reqPath === '/__stubs/jsx-runtime.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end('export function jsx() { return null; } export function jsxs() { return null; }');
      return;
    }

    if (reqPath === '/__stubs/scheduler.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(
        'export function createCachedRectTracker() { return { observe(){}, getRect(){ return null; }, refresh(){}, disconnect(){} }; }' +
          'export function subscribe() { return () => {}; }' +
          'export function subscribePointer() { return () => {}; }'
      );
      return;
    }

    if (reqPath === '/__stubs/empty.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end('export default {};');
      return;
    }

    if (reqPath.startsWith('/ogl/')) {
      const rel = reqPath.slice('/ogl/'.length).replace(/\.\./g, '');
      let full = path.join(OGL_SRC_DIR, rel);
      if (!fs.existsSync(full) && fs.existsSync(`${full}.js`)) {
        full = `${full}.js`;
      }
      if (fs.existsSync(full) && fs.statSync(full).isFile()) {
        res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
        fs.createReadStream(full).pipe(res);
        return;
      }
    }

    res.writeHead(404);
    res.end('Not found');
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function encodeWebpUnderLimit(pngBuffer, outPath) {
  let quality = 88;
  let webpBuf = await sharp(pngBuffer).webp({ quality, effort: 5 }).toBuffer();
  while (webpBuf.length >= MAX_POSTER_BYTES && quality > 50) {
    quality -= 6;
    webpBuf = await sharp(pngBuffer).webp({ quality, effort: 6 }).toBuffer();
  }
  fs.writeFileSync(outPath, webpBuf);
  return { bytes: webpBuf.length, quality };
}

async function run() {
  const { url } = parseArgs();
  fs.mkdirSync(POSTERS_DIR, { recursive: true });

  let serverInfo = null;
  let targetUrl = url;

  if (!targetUrl) {
    serverInfo = await startHarnessServer();
    targetUrl = `http://127.0.0.1:${serverInfo.port}/`;
  }

  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'],
  });

  const results = [];
  try {
    const context = await browser.newContext({
      viewport: { width: WIDTH, height: HEIGHT },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    if (url) {
      await page.goto(targetUrl, { waitUntil: 'networkidle' });
      for (const theme of THEMES) {
        for (const mode of MODES) {
          await page.evaluate(
            ({ t, m }) => {
              document.cookie = `clar_theme=${t}; path=/`;
              document.cookie = `clar_mode=${m}; path=/`;
              document.cookie = `clar_fx=full; path=/`;
            },
            { t: theme, m: mode }
          );
          await page.reload({ waitUntil: 'networkidle' });
          await page.waitForSelector('[data-testid="hero-scene"][data-webgl-active="true"]', {
            timeout: 15000,
          });
          await page.waitForTimeout(250);
          const canvasEl = page.locator('[data-testid="hero-scene"] canvas');
          const png = await canvasEl.screenshot({ type: 'png' });
          const outPath = path.join(POSTERS_DIR, `${theme}-${mode}.webp`);
          const stats = await encodeWebpUnderLimit(png, outPath);
          results.push({ file: `${theme}-${mode}.webp`, ...stats });
          if (mode === 'dark') {
            const aliasPath = path.join(POSTERS_DIR, `${theme}.webp`);
            fs.copyFileSync(outPath, aliasPath);
            results.push({ file: `${theme}.webp`, ...stats });
          }
        }
      }
    } else {
      await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
      const ready = await page.evaluate(() => Boolean(window.__HERO_POSTER__?.ready));
      if (!ready) {
        throw new Error('WebGL harness failed to initialize in headless Chromium');
      }

      for (const theme of THEMES) {
        for (const mode of MODES) {
          const ok = await page.evaluate(
            ({ t, m }) => window.__HERO_POSTER__.renderCombo(t, m),
            { t: theme, m: mode }
          );
          if (!ok) throw new Error(`Failed rendering ${theme}-${mode}`);
          await page.waitForTimeout(40);
          const png = await page.locator('#hero-canvas').screenshot({ type: 'png' });
          const outPath = path.join(POSTERS_DIR, `${theme}-${mode}.webp`);
          const stats = await encodeWebpUnderLimit(png, outPath);
          results.push({ file: `${theme}-${mode}.webp`, ...stats });
          if (mode === 'dark') {
            const aliasPath = path.join(POSTERS_DIR, `${theme}.webp`);
            fs.copyFileSync(outPath, aliasPath);
            results.push({ file: `${theme}.webp`, ...stats });
          }
        }
      }
    }

    if (errors.length > 0) {
      throw new Error(`Browser console/page errors during poster generation: ${errors.join(' | ')}`);
    }

    console.log('Generated posters under', POSTERS_DIR);
    for (const r of results) {
      const kb = (r.bytes / 1024).toFixed(2);
      const status = r.bytes < MAX_POSTER_BYTES ? 'OK' : 'OVER_LIMIT';
      console.log(`  ${r.file.padEnd(28)} ${kb.padStart(6)} KB (q=${r.quality}) [${status}]`);
      if (r.bytes >= MAX_POSTER_BYTES) {
        throw new Error(`Poster ${r.file} exceeded 80 KB (${r.bytes} bytes)`);
      }
    }
  } finally {
    await browser.close();
    serverInfo?.server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
