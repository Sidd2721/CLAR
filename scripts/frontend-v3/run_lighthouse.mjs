import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const FRONTEND_DIR = path.join(ROOT, 'frontend');
const OUT_DIR = path.join(ROOT, 'docs', 'frontend-v3', 'after');
fs.mkdirSync(OUT_DIR, { recursive: true });

const lhCli = path.join(FRONTEND_DIR, 'node_modules', 'lighthouse', 'cli', 'index.js');
const BASE_URL = 'http://127.0.0.1:8000';
const results = {};

for (const r of ['/', '/check', '/overview']) {
  const outJson = path.join(OUT_DIR, `lh-${r === '/' ? 'landing' : r.slice(1)}.json`);
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      execFileSync(
        process.execPath,
        [
          lhCli,
          `${BASE_URL}${r}`,
          '--output=json',
          `--output-path=${outJson}`,
          '--chrome-flags=--headless=new --no-sandbox --disable-gpu',
          '--only-categories=performance,accessibility',
          '--quiet',
        ],
        { cwd: FRONTEND_DIR, stdio: 'pipe', timeout: 90000 }
      );
      const lhr = JSON.parse(fs.readFileSync(outJson, 'utf8'));
      results[r] = {
        performance: lhr.categories?.performance?.score ?? null,
        accessibility: lhr.categories?.accessibility?.score ?? null,
        lcpMs: Math.round(lhr.audits?.['largest-contentful-paint']?.numericValue ?? 0),
        cls: Number((lhr.audits?.['cumulative-layout-shift']?.numericValue ?? 0).toFixed(4)),
        tbtMs: Math.round(lhr.audits?.['total-blocking-time']?.numericValue ?? 0),
        fcpMs: Math.round(lhr.audits?.['first-contentful-paint']?.numericValue ?? 0),
        inpMs: lhr.audits?.['interaction-to-next-paint']?.numericValue ?? null,
      };
      console.log(`LH_OK ${r}:`, JSON.stringify(results[r]));
      break;
    } catch (err) {
      results[r] = { error: String(err?.message || err) };
      console.log(`LH_ERR ${r} (attempt ${attempt}):`, results[r].error.slice(0, 140));
    }
  }
}

fs.writeFileSync(path.join(OUT_DIR, 'lighthouse-after.json'), JSON.stringify(results, null, 2));
console.log('LIGHTHOUSE_AFTER_DONE');
