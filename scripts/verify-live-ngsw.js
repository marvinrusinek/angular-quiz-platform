#!/usr/bin/env node
/**
 * Post-deploy check: every `ngsw.json` hash must equal the SHA-1 of the bytes the LIVE site actually serves. A single mismatch
 * (for example a CRLF text file that Git committed as LF) makes Angular's service worker degrade to EXISTING_CLIENTS_ONLY: no offline
 * support and no updates. Run it after every deploy, then also open <site>/ngsw/state from a page the worker controls and expect
 * "Driver state: NORMAL".
 *
 *   node scripts/verify-live-ngsw.js [https://marvinrusinek.github.io/angular-quiz-platform]
 *
 * Exits non-zero on any mismatch. Needs only Node 18+ (global fetch).
 */
const crypto = require('crypto');

const BASE = (process.argv[2] || 'https://marvinrusinek.github.io/angular-quiz-platform').replace(/\/+$/, '');
const ORIGIN = new URL(BASE).origin;

async function main() {
  const manifest = await (await fetch(`${BASE}/ngsw.json?cb=${Date.now()}`)).json();
  const keys = Object.keys(manifest.hashTable);
  const bad = [];
  let ok = 0;
  const queue = [...keys];
  await Promise.all(
    Array.from({ length: 12 }, async () => {
      while (queue.length) {
        const key = queue.pop();
        const res = await fetch(`${ORIGIN}${key}?cb=${Date.now()}`);
        const sha = crypto.createHash('sha1').update(Buffer.from(await res.arrayBuffer())).digest('hex');
        if (res.ok && sha === manifest.hashTable[key]) ok++;
        else bad.push(`${key} (HTTP ${res.status})`);
      }
    })
  );
  console.log(`[live-ngsw] ${ok}/${keys.length} manifest entries match the bytes served at ${BASE}`);
  if (bad.length) {
    console.error(`[live-ngsw] FAIL: ${bad.length} mismatched, e.g. ${bad.slice(0, 5).join(', ')}`);
    process.exit(1);
  }
  console.log('[live-ngsw] PASS (also confirm <site>/ngsw/state says "Driver state: NORMAL")');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
