import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const NEXT_DIR = path.join(ROOT, 'frontend', '.next');
const outFile = process.argv[2] || path.join(ROOT, 'docs', 'frontend-v3', 'before', 'bundle-before.json');

const bm = JSON.parse(fs.readFileSync(path.join(NEXT_DIR, 'build-manifest.json'), 'utf8'));
const baseFiles = new Set([...(bm.polyfillFiles || []), ...(bm.rootMainFiles || [])]);

function gzipSize(relPath) {
  const clean = relPath.replace(/^\/_next\//, '');
  const full = path.join(NEXT_DIR, clean);
  if (!fs.existsSync(full)) return { raw: 0, gzip: 0 };
  const buf = fs.readFileSync(full);
  return { raw: buf.length, gzip: zlib.gzipSync(buf).length };
}

function sumFiles(files) {
  let raw = 0;
  let gzip = 0;
  for (const f of files) {
    if (!f.endsWith('.js')) continue;
    const s = gzipSize(f);
    raw += s.raw;
    gzip += s.gzip;
  }
  return { rawBytes: raw, gzipBytes: gzip, gzipKB: Number((gzip / 1024).toFixed(2)) };
}

const keyRoutes = ['/', '/login', '/check', '/overview', '/goals', '/history', '/insights', '/sandbox', '/settings', '/data-sources', '/design-system'];
const result = {
  sharedBase: sumFiles(baseFiles),
  routes: {},
};

for (const route of keyRoutes) {
  const manifestRel = route === '/' ? 'server/app/page_client-reference-manifest.js' : `server/app${route}/page_client-reference-manifest.js`;
  const manifestPath = path.join(NEXT_DIR, manifestRel);
  const routeFiles = new Set(baseFiles);
  if (fs.existsSync(manifestPath)) {
    const code = fs.readFileSync(manifestPath, 'utf8');
    const idx = code.indexOf(' = {');
    if (idx !== -1) {
      const jsonStr = code.slice(idx + 3).replace(/;?\s*$/, '');
      try {
        const parsed = JSON.parse(jsonStr);
        for (const mod of Object.values(parsed.clientModules || {})) {
          if (mod.async) continue; // exclude async lazy chunks from initial JS
          for (const ch of mod.chunks || []) {
            routeFiles.add(ch);
          }
        }
      } catch {}
    }
  }
  result.routes[route] = {
    chunkCount: routeFiles.size,
    ...sumFiles(routeFiles),
  };
}

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(result, null, 2));
console.log('BUNDLE_REPORT_WRITTEN', outFile);
console.log(JSON.stringify(result, null, 2));
