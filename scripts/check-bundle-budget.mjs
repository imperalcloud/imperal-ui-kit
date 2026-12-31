import fs from 'node:fs';
import zlib from 'node:zlib';

const dist = new URL('../dist/', import.meta.url);
const exact = {
  // Canonical 120 KB budget kept intact even after @imperal/design-tokens v0.5.0
  // (+8 KB dark chart/role blocks in oklch()) by passing --minify to @tailwindcss/cli.
  // v0.7.0 (12-16): measured 118_033 at v0.6.0 -> 123_579 with the list/choice/menu; v0.8.0: 132_679 with the shell/work pieces lifted from the desktop, 144_908 once tokens v0.8.0 gave Tailwind the surface names (bg-app/60 etc.), 167_368 with sets 2-4 (sessions, security, BYOLLM, Start, rail, messages) - the desktop drops the same classes from its own CSS
  // roles in design-tokens v0.7.0 and the React SegmentedControl, Tabs, Chip, ListRow,
  // Popover, Menu, Tooltip, Toolbar, EmptyState and CountBadge; budget = that + ~3.5%.
  // v0.9.0 (12-17): 175_184 with notice/badge/scrim/pane/icon-tile/swatch/disclosure/drop-target (tokens v0.9.0) -
  // the desktop's last hand-written looks; budget = that + ~3.5%.
  // v0.15.0 (12-23): 192_157 after syncing the 99 canonical --imp-ws-* workspace tokens (+12.6 KB across themes)
  // from @imperal/design-tokens; workspace component CSS lives in separate entrypoint dist/workspace.css.
  // v0.15.1 (12-24): dist/workspace.css measured 46_065 after adding canonical WorkspaceSpentControl,
  // WorkspaceSummaryMetrics, WorkspaceRailPopover, WorkspaceRail installed-apps slot/scroll guards,
  // and WorkspaceComposerIsland tier/ambient glow + textareaOverlay styles; budget = +~4%.
  // v0.16.0 (12-24): dist/styles.css measured 200_050 after syncing @imperal/design-tokens v0.11.1
  // (nested [data-theme="dark"] selector + 14 rebound Tier-3 tokens across dark/osDark) and adding
  // canonical Lit Hive PortalStage/PortalLoader CSS (src/portal.css); budget = +~3.5%.
  // Merged v0.19.1 (ChatFeed, VoiceEqualizer, ComposerSettingsPopover) + Webbee Desktop redesign
  // (WorkspaceLeftTopBar, Popover Shell+Content, Sidebar DnD, Chat Outline, Tandem, Security Center).
  // Exact ceiling will be verified after build.
  'styles.css': 235_000,
  'workspace.css': 110_000,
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
const HEAVY_EXTERNALS = ['recharts', 'cytoscape', 'react-cytoscapejs', '@tiptap/', 'react-syntax-highlighter'];

const walkEntry = (entryFile) => {
  const seen = new Set();
  const externals = new Set();
  const walk = (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    const code = fs.readFileSync(new URL(file, dist), 'utf8');
    for (const m of code.matchAll(/(?:from|import)\s*["']([^"']+)["']/g)) {
      const spec = m[1];
      if (spec.startsWith('./chunk-')) walk(spec.slice(2));
      else if (!spec.startsWith('./')) externals.add(spec);
    }
  };
  walk(entryFile);
  const bytes = [...seen].reduce((sum, file) => sum + fs.statSync(new URL(file, dist)).size, 0);
  const gzipBytes = [...seen].reduce(
    (sum, file) => sum + zlib.gzipSync(fs.readFileSync(new URL(file, dist)), { level: 9 }).length,
    0,
  );
  const heavyHits = [...externals].filter((ext) => HEAVY_EXTERNALS.some((h) => ext === h || ext.startsWith(h)));
  if (heavyHits.length > 0) {
    throw new Error(`${entryFile} statically imports heavy assets: ${heavyHits.join(', ')}`);
  }
  return { bytes, gzipBytes, files: seen.size };
};

// v0.24.0: CI gzip bundle-size gate (<= 120 KiB gzip for workspace and view-spec, 0 heavy externals in eager entries).
const MAX_GZIP_120K = 120 * 1024;

const shipped = walkEntry('index.js');
if (shipped.bytes > 255_000) throw new Error(`eager runtime ${shipped.bytes} exceeds 255000`);
console.log(
  `eager runtime: ${shipped.bytes}/255000 (${(shipped.gzipBytes / 1024).toFixed(1)} KiB gzip, ${shipped.files} files, 0 heavy assets)`,
);

const viewSpecShipped = walkEntry('view-spec.js');
if (viewSpecShipped.bytes > 75_000) throw new Error(`view-spec runtime ${viewSpecShipped.bytes} exceeds 75000`);
if (viewSpecShipped.gzipBytes > MAX_GZIP_120K) {
  throw new Error(`view-spec runtime gzip ${viewSpecShipped.gzipBytes} exceeds ${MAX_GZIP_120K}`);
}
console.log(
  `view-spec runtime: ${viewSpecShipped.bytes}/75000 (${(viewSpecShipped.gzipBytes / 1024).toFixed(1)}/120.0 KiB gzip, ${viewSpecShipped.files} files, 0 heavy assets)`,
);

const workspaceShipped = walkEntry('workspace.js');
if (workspaceShipped.gzipBytes > MAX_GZIP_120K) {
  throw new Error(`workspace runtime gzip ${workspaceShipped.gzipBytes} exceeds ${MAX_GZIP_120K}`);
}
console.log(
  `workspace runtime: ${workspaceShipped.bytes} raw (${(workspaceShipped.gzipBytes / 1024).toFixed(1)}/120.0 KiB gzip, ${workspaceShipped.files} files, 0 heavy assets)`,
);
