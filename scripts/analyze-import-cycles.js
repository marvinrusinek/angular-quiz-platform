#!/usr/bin/env node
/**
 * Import-cycle analyser for src/app (non-spec .ts files). Reproducible baseline for the "Project-wide Circular Dependency Audit".
 *
 * Builds the file-to-file import graph (static `import` and `export ... from`, relative paths and the tsconfig path aliases), INCLUDING
 * type-only imports, and prints every strongly connected component (SCC) with more than one file: each is a group of files that depend on each other.
 * It does NOT yet separate runtime edges from type-only edges (`import type` / interface-only imports); that is part of the audit.
 *
 * Usage:
 *   node scripts/analyze-import-cycles.js            summary + the files of every cycle
 *   node scripts/analyze-import-cycles.js --md       the same as Markdown
 *   node scripts/analyze-import-cycles.js --json out.json
 * Exit code is 0 (it reports; it does not enforce). CI enforcement is a separate, later step.
 */
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const cfg = ts.readConfigFile(path.join(root, 'tsconfig.json'), ts.sys.readFile).config.compilerOptions;
const paths = cfg.paths || {};
const baseUrl = path.resolve(root, cfg.baseUrl || '.');
const toPosix = (p) => p.split(path.sep).join('/');

const files = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') walk(full);
    } else if (/\.ts$/.test(entry.name) && !/\.spec\.ts$/.test(entry.name) && !/\.d\.ts$/.test(entry.name)) {
      files.push(toPosix(full));
    }
  }
})(path.join(root, 'src', 'app'));
const known = new Set(files);

function resolveSpecifier(from, spec) {
  const candidates = [];
  if (spec.startsWith('.')) candidates.push(path.resolve(path.dirname(from), spec));
  else {
    for (const [key, targets] of Object.entries(paths)) {
      const star = key.indexOf('*');
      const prefix = key.slice(0, star < 0 ? undefined : star);
      if (star < 0 ? spec === key : spec.startsWith(prefix)) {
        for (const t of targets) candidates.push(path.resolve(baseUrl, star < 0 ? t : t.replace('*', spec.slice(prefix.length))));
      }
    }
  }
  for (const c of candidates) for (const suffix of ['.ts', '/index.ts']) { const p = toPosix(c + suffix); if (known.has(p)) return p; }
  return null;
}

const graph = new Map();
for (const f of files) {
  const sf = ts.createSourceFile(f, fs.readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true);
  const out = new Set();
  sf.forEachChild((n) => {
    if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier)) {
      const r = resolveSpecifier(f, n.moduleSpecifier.text);
      if (r && r !== f) out.add(r);
    }
  });
  graph.set(f, [...out]);
}

// Tarjan's strongly connected components
let counter = 0;
const stack = [], onStack = new Set(), index = new Map(), low = new Map(), cycles = [];
function visit(v) {
  index.set(v, counter); low.set(v, counter++); stack.push(v); onStack.add(v);
  for (const w of graph.get(v) || []) {
    if (!index.has(w)) { visit(w); low.set(v, Math.min(low.get(v), low.get(w))); }
    else if (onStack.has(w)) low.set(v, Math.min(low.get(v), index.get(w)));
  }
  if (low.get(v) === index.get(v)) {
    const comp = []; let w;
    do { w = stack.pop(); onStack.delete(w); comp.push(w); } while (w !== v);
    if (comp.length > 1) cycles.push(comp);
  }
}
for (const f of files) if (!index.has(f)) visit(f);

const rel = (f) => toPosix(path.relative(path.join(root, 'src', 'app'), f));
const sorted = cycles.map((c) => c.map(rel).sort()).sort((a, b) => b.length - a.length || a[0].localeCompare(b[0]));
const total = sorted.reduce((n, c) => n + c.length, 0);
const md = process.argv.includes('--md');
console.log((md ? '**' : '') + `Files analysed: ${files.length}. Import cycles (groups of more than one file that import each other): ${sorted.length}. Files in cycles: ${total}.` + (md ? '**\n' : ''));
sorted.forEach((c, i) => {
  console.log(md ? `\n### Cycle group ${i + 1}: ${c.length} files\n` : `\nCycle group ${i + 1}: ${c.length} files`);
  c.forEach((f) => console.log(md ? '- `' + f + '`' : '  ' + f));
});
const jsonIdx = process.argv.indexOf('--json');
if (jsonIdx > 0) fs.writeFileSync(process.argv[jsonIdx + 1], JSON.stringify(sorted, null, 1));
