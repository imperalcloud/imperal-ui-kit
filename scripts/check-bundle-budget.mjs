import fs from 'node:fs';
import path from 'node:path';

const dist = new URL('../dist/', import.meta.url);
const exact = {
  // Canonical 120 KB budget kept intact even after @imperal/design-tokens v0.5.0
  // (+8 KB dark chart/role blocks in oklch()) by passing --minify to @tailwindcss/cli.
  // v0.7.0 (12-16): measured 118_033 at v0.6.0 -> 123_579 with the list/choice/menu; v0.8.0: 132_679 with the shell/work pieces lifted from the desktop, 144_908 once tokens v0.8.0 gave Tailwind the surface names (bg-app/60 etc.), 167_368 with sets 2-4 (sessions, security, BYOLLM, Start, rail, messages) - the desktop drops the same classes from its own CSS
  // roles in design-tokens v0.7.0 and the React SegmentedControl, Tabs, Chip, ListRow,
  // Popover, Menu, Tooltip, Toolbar, EmptyState and CountBadge; budget = that + ~3.5%.
  // v0.9.0 (12-17): 175_184 with notice/badge/scrim/pane/icon-tile/swatch/disclosure/drop-target (tokens v0.9.0) -
  // the desktop's last hand-written looks; budget = that + ~3.5%.
  'styles.css': 181_000,
  'lazy.js': 8_000,
  'provider.js': 8_000,
};
for (const [file, max] of Object.entries(exact)) {
  const size = fs.statSync(new URL(file, dist)).size;
  if (size > max) throw new Error(`${file} ${size} exceeds ${max}`);
  console.log(`${file}: ${size}/${max}`);
}
// eager runtime = index.js plus every chunk its static imports reach (walked), not every chunk in dist: the chunks
// that only the shell/work/controls entries load are not shipped to a consumer of the main entry
const seen = new Set();
const walk = (file) => {
  if (seen.has(file)) return;
  seen.add(file);
  const code = fs.readFileSync(path.join(new URL(dist).pathname, file), 'utf8');
  for (const m of code.matchAll(/(?:from|import)\s*["']\.\/(chunk-[\w-]+\.js)["']/g)) walk(m[1]);
};
walk('index.js');
const shipped = [...seen].reduce((sum, file) => sum + fs.statSync(path.join(new URL(dist).pathname, file)).size, 0);
if (shipped > 220_000) throw new Error(`eager runtime ${shipped} exceeds 220000`);
console.log(`eager runtime: ${shipped}/220000`);
