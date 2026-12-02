import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

import { loadCanonicalTokens, loadKitCatalog } from './catalog.mjs';
import { runKitGuard } from './index.mjs';
import {
  scanG1RawColors,
  scanG2PaletteTailwind,
  scanG3ImpTokenOverride,
  scanG4DuplicateComponents,
  scanG5LocalKitDeps,
} from './rules.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CLI_PATH = resolve(__dirname, 'cli.mjs');

const tempDirs = [];

function createTempProject(files) {
  const dir = mkdtempSync(join(tmpdir(), 'imp-guard-test-'));
  tempDirs.push(dir);
  for (const [relPath, content] of Object.entries(files)) {
    const abs = join(dir, relPath);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content, 'utf8');
  }
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    rmSync(dir, { recursive: true, force: true });
  }
});

describe('kit-guard rules G1–G5', () => {
  const tokensCatalog = loadCanonicalTokens();
  const kitCatalog = loadKitCatalog();

  describe('G1-NO-RAW-COLOR', () => {
    it('flags raw hex and color functions in CSS and TSX', () => {
      const css = `.box { color: #ff00aa; background: rgba(10, 20, 30, 0.5); border-color: oklch(0.7 0.15 140); }`;
      const cssFindings = scanG1RawColors('src/app.css', css, tokensCatalog);
      expect(cssFindings.map((f) => f.match)).toEqual([
        '#ff00aa',
        'rgba(10, 20, 30, 0.5)',
        'oklch(0.7 0.15 140)',
      ]);

      const tsx = `export const x = () => <div style={{ color: '#112233', background: 'hsl(210, 50%, 40%)' }} />;`;
      const tsxFindings = scanG1RawColors('src/Foo.tsx', tsx, tokensCatalog);
      expect(tsxFindings.map((f) => f.match)).toEqual([
        '#112233',
        'hsl(210, 50%, 40%)',
      ]);
    });

    it('allows defensive fallback literals inside canonical var(--imp-*, <fallback>)', () => {
      const css = `
        .card {
          color: var(--imp-color-text, #e2e8f0);
          background: var(--imp-surface-1, rgba(15, 23, 42, 0.85));
          border: 1px solid var(--imp-border-subtle, hsl(220 14% 20% / 0.6));
          box-shadow: 0 2px 8px var(--imp-shadow-color, rgba(0, 0, 0, 0.25));
        }
      `;
      expect(scanG1RawColors('src/card.css', css, tokensCatalog)).toEqual([]);

      const tsx = `
        export const CardBox = () => (
          <div style={{ color: 'var(--imp-color-primary, #f59e0b)', background: 'var(--imp-surface-2, rgba(255,255,255,0.04))' }} />
        );
      `;
      expect(scanG1RawColors('src/CardBox.tsx', tsx, tokensCatalog)).toEqual([]);
    });

    it('still flags fallbacks on non-canonical CSS variables and raw colors outside var()', () => {
      const css = `
        .bad {
          color: var(--custom-brand, #ff0000);
          border-color: var(--imp-not-a-real-layout-var, #00ff00);
          background: var(--imp-color-bg, #000000);
          outline-color: #abcdef;
        }
      `;
      const findings = scanG1RawColors('src/bad.css', css, tokensCatalog);
      expect(findings.map((f) => f.match)).toEqual(['#ff0000', '#00ff00', '#abcdef']);
    });

    it('ignores comments, URL/SVG anchors, CSS ID selectors, token-backed rgb(), and Tailwind arbitrary classes', () => {
      const css = `
        /* #ff0000 rgba(1,2,3,0.4) */
        #deadbe {
          background: rgb(var(--imp-color-primary-rgb) / 0.5);
          clip-path: url(#clip01);
        }
      `;
      expect(scanG1RawColors('src/safe.css', css, tokensCatalog)).toEqual([]);

      const tsx = `
        // #123456
        export const Safe = () => (
          <a href="/docs#abcdef" className="bg-[#123456] text-[rgba(1,2,3,0.5)]">link</a>
        );
      `;
      expect(scanG1RawColors('src/Safe.tsx', tsx, tokensCatalog)).toEqual([]);
    });
  });

  describe('G2-NO-PALETTE-TAILWIND', () => {
    it('flags palette utilities and arbitrary color utilities in TSX and CSS @apply', () => {
      const tsx = `
        export const Panel = () => (
          <div className="bg-slate-900 text-white/60 hover:border-emerald-500 bg-[#112233] text-[rgba(0,0,0,0.4)] bg-app text-body" />
        );
      `;
      const findings = scanG2PaletteTailwind('src/Panel.tsx', tsx);
      expect(findings.map((f) => f.match)).toEqual([
        'bg-slate-900',
        'text-white/60',
        'hover:border-emerald-500',
        'bg-[#112233]',
        'text-[rgba(0,0,0,0.4)]',
      ]);

      const css = `
        .btn { @apply bg-zinc-800 text-body; }
        /* non-@apply class name in selector is ignored */
        .bg-slate-900 { color: inherit; }
      `;
      const cssFindings = scanG2PaletteTailwind('src/btn.css', css);
      expect(cssFindings.map((f) => f.match)).toEqual(['bg-zinc-800']);
    });
  });

  describe('G3-NO-IMP-OVERRIDE', () => {
    it('flags canonical --imp-* overrides in CSS, setProperty(), and inline style objects, but allows app-local vars', () => {
      const css = `
        :root {
          --imp-color-primary: #ff0000;
          --imp-composer-h: 56px;
        }
      `;
      const cssFindings = scanG3ImpTokenOverride('src/app.css', css, tokensCatalog);
      expect(cssFindings.map((f) => f.match)).toEqual(['--imp-color-primary']);

      const tsx = `
        export function applyTheme(el: HTMLElement) {
          el.style.setProperty('--imp-radius-md', '12px');
          el.style.setProperty('--imp-composer-h', '64px');
          return <div style={{ '--imp-surface-1': '#000', '--imp-local-pane-w': '280px' } as any} />;
        }
      `;
      const tsxFindings = scanG3ImpTokenOverride('src/ThemeLeak.tsx', tsx, tokensCatalog);
      expect(tsxFindings.map((f) => f.match)).toEqual(['--imp-radius-md', '--imp-surface-1']);
    });
  });

  describe('G4-NO-DUPLICATE-COMPONENT', () => {
    it('flags local components duplicating @imperal/ui-kit and synonyms', () => {
      const dupButton = `export function Button() { return <button>Click</button>; }`;
      const dupFindings = scanG4DuplicateComponents('src/components/Button.tsx', dupButton, kitCatalog);
      expect(dupFindings).toHaveLength(1);
      expect(dupFindings[0].rule).toBe('G4-NO-DUPLICATE-COMPONENT');

      const dupDialog = `export default function() { return <div role="dialog" />; }`;
      const dialogFindings = scanG4DuplicateComponents('src/components/Dialog.tsx', dupDialog, kitCatalog);
      expect(dialogFindings).toHaveLength(1);
    });

    it('allows @imperal/ui-kit re-exports/wrappers, Next.js route files, and non-kit components', () => {
      const wrapper = `
        import { DButton } from '@imperal/ui-kit';
        export function Button(props: any) { return <DButton {...props} />; }
      `;
      expect(scanG4DuplicateComponents('src/components/Button.tsx', wrapper, kitCatalog)).toEqual([]);

      const routeFile = `export default function Page() { return <main />; }`;
      expect(scanG4DuplicateComponents('src/app/page.tsx', routeFile, kitCatalog)).toEqual([]);

      const desktopScreen = `export function DesktopConversations() { return <section />; }`;
      expect(
        scanG4DuplicateComponents('src/components/DesktopConversations.tsx', desktopScreen, kitCatalog),
      ).toEqual([]);
    });
  });

  describe('G5-NO-LOCAL-KIT-DEP', () => {
    it('flags file:/link:/workspace: and unpinned git refs, allows pinned tags/SHAs/semver', () => {
      const badDir = createTempProject({
        'package.json': JSON.stringify(
          {
            dependencies: {
              '@imperal/ui-kit': 'file:../imperal-ui-kit',
              '@imperal/design-tokens': 'github:imperalcloud/imperal-design-tokens#main',
            },
          },
          null,
          2,
        ),
      });
      const badFindings = scanG5LocalKitDeps(join(badDir, 'package.json'));
      expect(badFindings).toHaveLength(2);
      expect(badFindings.every((f) => f.rule === 'G5-NO-LOCAL-KIT-DEP')).toBe(true);

      const goodDir = createTempProject({
        'package.json': JSON.stringify(
          {
            dependencies: {
              '@imperal/ui-kit': 'git+https://github.com/imperalcloud/imperal-ui-kit.git#v0.3.1',
              '@imperal/design-tokens': 'github:imperalcloud/imperal-design-tokens#v0.3.0',
            },
            devDependencies: {
              '@imperal/ui-kit': '^0.3.1',
            },
          },
          null,
          2,
        ),
      });
      expect(scanG5LocalKitDeps(join(goodDir, 'package.json'))).toEqual([]);
    });
  });
});

describe('kit-guard exemptions, ratchet baseline, and CLI', () => {
  it('enforces allowPaths for G1/G3/G4 and rejects allowPaths exemptions for G2', () => {
    const dir = createTempProject({
      'package.json': JSON.stringify({
        dependencies: {
          '@imperal/ui-kit': 'git+https://github.com/imperalcloud/imperal-ui-kit.git#v0.3.1',
        },
      }),
      'kit-guard.config.json': JSON.stringify({
        allowPaths: {
          G1: ['src/hero.css'],
          G3: ['src/theme/ThemeRoot.tsx'],
          G4: ['src/components/Button.tsx'],
        },
      }),
      'src/hero.css': `.hero { background: #123456; }`,
      'src/theme/ThemeRoot.tsx': `export const apply = (el: HTMLElement) => el.style.setProperty('--imp-color-primary', 'var(--imp-color-accent)');`,
      'src/components/Button.tsx': `export function Button() { return <button />; }`,
      'src/PaletteLeak.tsx': `export const X = () => <div className="bg-slate-900" />;`,
    });

    const result = runKitGuard({ rootDir: dir });
    expect(result.ok).toBe(false);
    expect(result.exemptedByRule['G1-NO-RAW-COLOR']).toBe(1);
    expect(result.exemptedByRule['G3-NO-IMP-OVERRIDE']).toBe(1);
    expect(result.exemptedByRule['G4-NO-DUPLICATE-COMPONENT']).toBe(1);
    expect(result.findings.map((f) => `${f.rule}:${f.file}`)).toEqual([
      'G2-NO-PALETTE-TAILWIND:src/PaletteLeak.tsx',
    ]);

    const badG2Dir = createTempProject({
      'package.json': JSON.stringify({ name: 'bad-g2' }),
      'kit-guard.config.json': JSON.stringify({
        allowPaths: {
          G2: ['src/PaletteLeak.tsx'],
        },
      }),
    });
    expect(() => runKitGuard({ rootDir: badG2Dir })).toThrow(
      /G2-NO-PALETTE-TAILWIND does not permit allowPaths exemptions/,
    );
  });

  it('supports ratchet baseline lifecycle (write, shift lines, detect new, notice resolved, --no-baseline)', () => {
    const dir = createTempProject({
      'package.json': JSON.stringify({ name: 'fixture' }),
      'src/legacy.css': `.a { color: #111111; }\n.b { color: #222222; }\n`,
    });

    // 1. Write baseline via CLI
    const updateOut = execFileSync(process.execPath, [CLI_PATH, '--root', dir, '--update-baseline'], {
      encoding: 'utf8',
    });
    expect(updateOut).toContain('Baseline updated');

    // 2. Shift lines without adding violations -> still passes
    writeFileSync(
      join(dir, 'src/legacy.css'),
      `\n\n/* shifted lines */\n.a { color: #111111; }\n\n.b { color: #222222; }\n`,
      'utf8',
    );
    const jsonPass = JSON.parse(
      execFileSync(process.execPath, [CLI_PATH, '--root', dir, '--json'], { encoding: 'utf8' }),
    );
    expect(jsonPass.ok).toBe(true);
    expect(jsonPass.added).toHaveLength(0);
    expect(jsonPass.baselined).toHaveLength(2);

    // 3. Strict mode (--no-baseline) fails with exit 1
    let strictExit = 0;
    try {
      execFileSync(process.execPath, [CLI_PATH, '--root', dir, '--no-baseline'], {
        encoding: 'utf8',
        stdio: 'pipe',
      });
    } catch (err) {
      strictExit = err.status;
    }
    expect(strictExit).toBe(1);

    // 4. Adding a new violation fails the baseline ratchet
    writeFileSync(
      join(dir, 'src/legacy.css'),
      `.a { color: #111111; }\n.b { color: #222222; }\n.c { color: #333333; }\n`,
      'utf8',
    );
    const withNew = runKitGuard({ rootDir: dir });
    expect(withNew.ok).toBe(false);
    expect(withNew.added.map((f) => f.match)).toEqual(['#333333']);

    // 5. Fixing one baselined violation passes and reports resolvedCount === 1
    writeFileSync(join(dir, 'src/legacy.css'), `.a { color: #111111; }\n`, 'utf8');
    const afterFix = runKitGuard({ rootDir: dir });
    expect(afterFix.ok).toBe(true);
    expect(afterFix.resolvedCount).toBe(1);
    expect(afterFix.baselined).toHaveLength(1);
  });

  it('merges partial configOverrides.allowPaths safely without dropping other rules', () => {
    const dir = createTempProject({
      'package.json': JSON.stringify({ name: 'override-fixture' }),
      'src/hero.css': `.hero { background: #123456; }\n`,
      'src/tokens.css': `:root { --imp-color-primary: #abcdef; }\n`,
    });

    const result = runKitGuard({
      rootDir: dir,
      ignoreBaseline: true,
      configOverrides: {
        allowPaths: {
          G1: ['src/hero.css'],
        },
      },
    });
    expect(result.ok).toBe(false);
    expect(result.exemptedByRule['G1-NO-RAW-COLOR']).toBe(1);
    expect(result.summaryByRule['G1-NO-RAW-COLOR']).toBe(1);
    expect(result.summaryByRule['G3-NO-IMP-OVERRIDE']).toBe(1);

    expect(() =>
      runKitGuard({
        rootDir: dir,
        ignoreBaseline: true,
        configOverrides: {
          allowPaths: {
            'G2-NO-PALETTE-TAILWIND': ['src/hero.css'],
          },
        },
      }),
    ).toThrow(/G2-NO-PALETTE-TAILWIND does not permit allowPaths exemptions/);
  });

  it('tracks domain-named knownDuplicates in G4 without double-counting name matches and clears them on removal', () => {
    const dir = createTempProject({
      'package.json': JSON.stringify({ name: 'known-dups-fixture' }),
      'kit-guard.config.json': JSON.stringify({
        knownDuplicates: [
          { path: 'src/components/HiveCard.tsx', replacement: 'DCard', note: 'marketing card wrapper' },
          'src/components/SignupModal.tsx',
          { path: 'src/components/Button.tsx', replacement: 'DButton' },
          'src/components/AlreadyRemoved.tsx',
        ],
      }),
      'src/components/HiveCard.tsx': `export function HiveCard() { return <div className="bg-card" />; }\n`,
      'src/components/SignupModal.tsx': `export function SignupModal() { return <div className="bg-panel" />; }\n`,
      'src/components/Button.tsx': `export function Button() { return <button className="bg-primary" />; }\n`,
    });

    const initial = runKitGuard({ rootDir: dir, ignoreBaseline: true });
    expect(initial.ok).toBe(false);
    const g4Files = initial.findings
      .filter((f) => f.rule === 'G4-NO-DUPLICATE-COMPONENT')
      .map((f) => f.file)
      .sort();
    // Button.tsx is matched by catalog name only once (not duplicated by knownDuplicates),
    // AlreadyRemoved.tsx does not exist and produces no finding.
    expect(g4Files).toEqual([
      'src/components/Button.tsx',
      'src/components/HiveCard.tsx',
      'src/components/SignupModal.tsx',
    ]);
    const hiveHit = initial.findings.find((f) => f.file === 'src/components/HiveCard.tsx');
    expect(hiveHit?.suggestion).toContain('DCard');

    // Wildcards in knownDuplicates are rejected
    expect(() =>
      runKitGuard({
        rootDir: dir,
        ignoreBaseline: true,
        configOverrides: { knownDuplicates: ['src/components/*.tsx'] },
      }),
    ).toThrow(/explicit relative file path, not a wildcard pattern/);
  });

  it('allows Next.js dynamic route segments like [slug] in allowPaths while rejecting glob character classes', () => {
    const dir = createTempProject({
      'package.json': JSON.stringify({ name: 'nextjs-route-fixture' }),
      'src/app/blog/[slug]/opengraph-image.tsx': `export default function Img() { return { background: '#06080f' }; }\n`,
      'src/app/other/card.tsx': `export function CardBox() { return <div style={{ color: '#ff0000' }} />; }\n`,
    });

    const result = runKitGuard({
      rootDir: dir,
      ignoreBaseline: true,
      configOverrides: {
        allowPaths: {
          'G1-NO-RAW-COLOR': ['src/app/blog/[slug]/opengraph-image.tsx'],
        },
      },
    });
    expect(result.ok).toBe(false);
    expect(result.exemptedByRule['G1-NO-RAW-COLOR']).toBe(1);
    expect(result.findings.filter((f) => f.rule === 'G1-NO-RAW-COLOR').map((f) => f.file)).toEqual([
      'src/app/other/card.tsx',
    ]);

    for (const badPattern of [
      'src/app/[a-z]/opengraph-image.tsx',
      'src/app/foo[ab].tsx',
      'src/app/*/opengraph-image.tsx',
    ]) {
      expect(() =>
        runKitGuard({
          rootDir: dir,
          ignoreBaseline: true,
          configOverrides: {
            allowPaths: {
              'G1-NO-RAW-COLOR': [badPattern],
            },
          },
        }),
      ).toThrow(/explicit file path, not a wildcard pattern/);
    }
  });

  it('prefers consumer node_modules/@imperal/design-tokens/tokens.css when present', () => {
    const dir = createTempProject({
      'package.json': JSON.stringify({ name: 'consumer-tokens-fixture' }),
      'node_modules/@imperal/design-tokens/tokens.css': ':root { --imp-custom-consumer-token: #123456; }\n',
      'src/styles.css': '.bad { --imp-custom-consumer-token: #000000; }\n',
    });

    const result = runKitGuard({ rootDir: dir, ignoreBaseline: true });
    expect(result.ok).toBe(false);
    expect(result.tokensCount).toBe(1);
    expect(result.summaryByRule['G3-NO-IMP-OVERRIDE']).toBe(1);
    expect(result.findings.some((f) => f.rule === 'G3-NO-IMP-OVERRIDE' && f.match === '--imp-custom-consumer-token')).toBe(true);
  });
});
