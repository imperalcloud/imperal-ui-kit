import fs from 'node:fs';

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
  // v0.16.0 Variant A parity (12-24): dist/styles.css measured 206_138 after syncing 37 new
  // --imp-ws-* tokens (badges, 2-layer glow, tandem, chat outline, motion durations);
  // dist/workspace.css measured 67_535 after adding 2-layer Composer Glow, Voice EQ,
  // Security rail badge + shieldWave, 4 modes with No Asking, WorkspaceTandemPopover,
  // WorkspaceChatOutline (Google Docs-style), and WorkspaceSecurityCenter; budget = +~4%.
  // v0.16.0 Desktop 1420 parity (12-27): dist/workspace.css measured 83_610 after adding
  // WorkspaceLeftTopBar (54px horizontal + stacked), Popover Shell+Content island slots,
  // Sidebar Pointer DnD drop zones, 4 canonical sidebar signals, Outline+Pins dock actions,
  // hidden vertical scrollbar invariant, editorial chat tables/code blocks, and 375/768/860px
  // responsive chat/composer/outline parity; budget = +~4%.
  'styles.css': 207_000,
  'workspace.css': 87_000,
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
  const code = fs.readFileSync(new URL(file, dist), 'utf8');
  for (const m of code.matchAll(/(?:from|import)\s*["']\.\/(chunk-[\w-]+\.js)["']/g)) walk(m[1]);
};
walk('index.js');
const shipped = [...seen].reduce((sum, file) => sum + fs.statSync(new URL(file, dist)).size, 0);
if (shipped > 220_000) throw new Error(`eager runtime ${shipped} exceeds 220000`);
console.log(`eager runtime: ${shipped}/220000`);
