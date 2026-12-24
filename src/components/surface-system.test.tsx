import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DeclarativeRenderer } from '../index';

afterEach(cleanup);

const here = dirname(fileURLToPath(import.meta.url));
const node = (type: string, props: Record<string, unknown>) => ({ type, props });

/** Unwrap the tint=0 base colour from v0.4.0 color-mix(in srgb, <base>, ...) formulas. */
function unwrapBaseColor(value: string): string {
  const trimmed = value.trim();
  const mix = trimmed.match(/^color-mix\(\s*in\s+[a-z0-9-]+\s*,\s*([^,]+?)\s*,/i);
  return mix ? mix[1].trim() : trimmed;
}

/**
 * 8-bit sRGB of a literal token colour, whichever notation the token file uses
 * (v0.4 hex or v0.5+ oklch(L C H) with L as 0..1 or %). null when not a literal.
 */
function rgbOf(value: string): [number, number, number] | null {
  const v = value.trim().toLowerCase();
  const hex = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/);
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].split('').map((c) => c + c).join('') : hex[1];
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const hsl = v.match(/^hsl\(\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%\s*\)$/);
  if (hsl) {
    const h = parseFloat(hsl[1]) / 360;
    const s = parseFloat(hsl[2]) / 100;
    const l = parseFloat(hsl[3]) / 100;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const ch = (t: number) => {
      const u = (t + 1) % 1;
      if (u < 1 / 6) return p + (q - p) * 6 * u;
      if (u < 1 / 2) return q;
      if (u < 2 / 3) return p + (q - p) * (2 / 3 - u) * 6;
      return p;
    };
    return [Math.round(ch(h + 1 / 3) * 255), Math.round(ch(h) * 255), Math.round(ch(h - 1 / 3) * 255)];
  }
  const ok = v.match(/^oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+([\d.]+)\s*\)$/);
  if (!ok) return null;
  const L = ok[1].endsWith('%') ? parseFloat(ok[1]) / 100 : parseFloat(ok[1]);
  const C = parseFloat(ok[2]);
  const H = (parseFloat(ok[3]) * Math.PI) / 180;
  const a = C * Math.cos(H);
  const b = C * Math.sin(H);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  const enc = (c: number) => {
    const x = Math.min(1, Math.max(0, c));
    return Math.round((x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055) * 255);
  };
  return [enc(lin[0]), enc(lin[1]), enc(lin[2])];
}

function collectBlocks(css: string, selectorRe: RegExp): string {
  const chunks: string[] = [];
  const re = new RegExp(selectorRe.source, selectorRe.flags.includes('g') ? selectorRe.flags : `${selectorRe.flags}g`);
  let match: RegExpExecArray | null;
  while ((match = re.exec(css)) !== null) {
    const openIdx = match.index + match[0].length - 1;
    let depth = 0;
    let endIdx = -1;
    for (let i = openIdx; i < css.length; i += 1) {
      if (css[i] === '{') depth += 1;
      else if (css[i] === '}') {
        depth -= 1;
        if (depth === 0) {
          endIdx = i;
          break;
        }
      }
    }
    if (endIdx > openIdx) chunks.push(css.slice(openIdx + 1, endIdx));
  }
  return chunks.join(';');
}

const sameRgb = (value: string, rgb: [number, number, number]) => {
  const got = rgbOf(value);
  return Boolean(got && got.every((c, i) => c === rgb[i]));
};

/**
 * Container chrome (border + radius + elevation) is defined ONCE, in the
 * .surface-* utilities. These tests are the guard rail: they fail if a
 * component starts hand-rolling `bg-card/40 border border-hair/50 rounded-lg`
 * again, which is how the kit drifted to 18 border colours and 8 radii.
 */
describe('field system', () => {
  // Every text-entry control must take its fill, hairline and placeholder from
  // the input tokens — never hand-rolled (bg-panel / bg-card/60 / bg-raised),
  // which is what made fields look like five different widgets.
  it('renders inputs and textareas through the shared control chrome', () => {
    const { container: input } = render(<DeclarativeRenderer node={node('Input', {
      placeholder: 'Search', param_name: 'q',
    })} />);
    const field = input.querySelector('input') as HTMLInputElement;
    expect(field.className).toContain('control-base');
    expect(field.className).not.toMatch(/bg-(panel|card|raised)/);

    const { container: area } = render(<DeclarativeRenderer node={node('TextArea', {
      placeholder: 'Notes', param_name: 'notes',
    })} />);
    const textarea = area.querySelector('textarea') as HTMLTextAreaElement;
    expect(textarea.className).toContain('control-base');
    expect(textarea.className).not.toMatch(/bg-(panel|card|raised)/);
  });

  it('keeps bespoke fields on the shared field chrome', () => {
    const { container } = render(<DeclarativeRenderer node={node('List', {
      items: [{ title: 'Alpha' }],
      searchable: true,
    })} />);
    const search = container.querySelector('input[type="text"]') as HTMLInputElement | null;
    if (search) {
      expect(search.className).toContain('field-chrome');
      expect(search.className).not.toMatch(/bg-card\/60|placeholder:text-subtle/);
    }
  });

  it.skipIf(!existsSync(resolve(here, '../../dist/styles.css')))(
    'defines the recessed field palette per theme', () => {
      const css = readFileSync(resolve(here, '../../dist/styles.css'), 'utf8');
      // Dark: the exact values the design calls for (direct or v0.4.0 tint=0 base;
      // accepts both unminified CSS functions and minified hex/oklch after LightningCSS).
      const inputSurfaces = [...css.matchAll(/--imp-color-surface-input:\s*([^;}]+)/g)]
        .map((m) => unwrapBaseColor(m[1]));
      expect(inputSurfaces.some((v) => sameRgb(v, [12, 12, 14]))).toBe(true);
      const placeholders = [...css.matchAll(/--imp-color-text-placeholder:\s*([^;}]+)/g)]
        .map((m) => unwrapBaseColor(m[1]));
      expect(placeholders.some((v) => sameRgb(v, [121, 121, 134]))).toBe(true);
      // The control reads the tokens rather than a literal colour.
      expect(css).toMatch(/\.control-base\b[^}]*var\(--imp-color-surface-input\)/);
    },
  );
});

describe('theme scoping', () => {
  // Regression: postcss-prefixwrap used to rewrite `:root[data-theme="light"]`
  // into `.imperal-ui[data-theme="light"]`, which matches nothing (the attribute
  // lives on <html>). The scoped `.imperal-ui:not([data-theme])` copy then won
  // by inheritance and light mode rendered dark cards on a light page.
  const dist = resolve(here, '../../dist/styles.css');
  // dist only exists after a build; on a clean checkout the authoritative
  // gate is scripts/scope-css.mjs, which fails the build itself.
  const built = existsSync(dist);

  it.skipIf(!built)('keeps theme palettes on global :root selectors', () => {
    const css = readFileSync(dist, 'utf8');
    expect(css).toMatch(/:root\[data-theme=["']?light["']?\]/);
    expect(css).toMatch(/(?:^|[,}])\s*\[data-theme=["']?dark["']?\]\s*\{/);
    expect(css).not.toMatch(/\.imperal-ui\[data-theme/);
    expect(css).not.toMatch(/\.imperal-ui:not\(\[data-theme\]\)/);
  });

  it('rebinds Tier-3 card/divider/label tokens inside vendored nested [data-theme="dark"] scope', () => {
    const tokens = readFileSync(resolve(here, '../../vendor/design-tokens/tokens.css'), 'utf8');
    expect(tokens).toMatch(/:root,\s*\n:root\[data-theme="dark"\],\s*\n\[data-theme="dark"\]\s*\{/);
    const darkBlock = collectBlocks(tokens, /\[data-theme="dark"\]\s*\{/g);
    expect(darkBlock).toContain('--imp-card-bg:');
    expect(darkBlock).toContain('--imp-card-border-color:');
    expect(darkBlock).toContain('--imp-card-border-color-hover:');
    expect(darkBlock).toContain('--imp-label-color:');
    expect(darkBlock).toContain('--imp-elevation-overlay:');
  });

  it.skipIf(!built)('defines a distinct card palette for each theme', () => {
    const css = readFileSync(dist, 'utf8');
    const values = [...css.matchAll(/--imp-color-surface-card:\s*([^;}]+)/g)]
      .map((m) => unwrapBaseColor(m[1]).toLowerCase());
    // At least one light (pure white) and one dark (rgb 20 20 21) declaration (tint=0 base).
    expect(values.some((v) => sameRgb(v, [255, 255, 255]))).toBe(true);
    expect(values.some((v) => sameRgb(v, [20, 20, 21]))).toBe(true);
  });
});

describe('light theme legibility', () => {
  const dist = resolve(here, '../../dist/styles.css');
  const built = existsSync(dist);

  const lum = (value: string) => {
    const rgb = rgbOf(value);
    if (!rgb) throw new Error(`not a literal colour: ${value}`);
    return rgb
      .map((c) => c / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((acc, v, i) => acc + [0.2126, 0.7152, 0.0722][i] * v, 0);
  };

  // Regression: hover/selected chips map to --imp-color-surface-2 (the Tailwind
  // bridge sends `hover:bg-gray-800` there). In the light theme surface-2 was
  // pure white, so hovering a menu link painted white on a near-white page and
  // the label disappeared. In LIGHT the ramp must DESCEND away from the page.
  it.skipIf(!built)('keeps the light hover surface darker than the page', () => {
    const css = readFileSync(dist, 'utf8');
    const body = collectBlocks(css, /:root\[data-theme=["']?light["']?\]\s*\{/g);
    expect(body.length).toBeGreaterThan(0);
    const read = (name: string) => unwrapBaseColor(body.match(new RegExp(`--imp-color-${name}:\\s*([^;}]+)`))?.[1] ?? '');

    const page = read('surface-0');
    const hover = read('surface-2');
    expect(rgbOf(page)).not.toBeNull();
    expect(rgbOf(hover)).not.toBeNull();
    // The hover chip must be a DARKER step, never white-on-white.
    expect(lum(hover)).toBeLessThan(lum(page));
    expect(sameRgb(hover, [255, 255, 255])).toBe(false);
  });

  // Regression: the bridge maps one variable per grey shade, shared by bg-* and
  // text-*. The dark shades point at SURFACE tokens, so `text-gray-900` rendered
  // as a background colour — white ink on a white page. Utilities pin the ink.
  it.skipIf(!built)('pins dark grey text utilities to ink tokens', () => {
    const css = readFileSync(dist, 'utf8');
    expect(css).toMatch(/\.text-gray-900[^{]*\{[^}]*var\(--imp-color-text\)/);
    expect(css).toMatch(/\.text-gray-700[^{]*\{[^}]*var\(--imp-color-text-subtle\)/);
  });
});

describe('surface system', () => {
  it('renders stat cards through the canonical raised surface', () => {
    const { container } = render(<DeclarativeRenderer node={node('Stat', { label: 'Monitors', value: 2 })} />);
    // The renderer wraps output in its scoped .imperal-ui root; assert on the card itself.
    const card = container.querySelector('.surface-raised') as HTMLElement;
    expect(card).toBeTruthy();
    expect(card.className).not.toMatch(/border-hair/);
    expect(card.className).not.toMatch(/rounded-lg/);
    expect(card.className).not.toMatch(/bg-card\/40/);
  });

  it('gives bordered cards the raised surface and clickable cards the interactive one', () => {
    const { container: plain } = render(<DeclarativeRenderer node={node('Card', { title: 'Plain', border: true })} />);
    expect(plain.querySelector('.surface-raised')).toBeTruthy();

    const { container: clickable } = render(<DeclarativeRenderer node={node('Card', {
      title: 'Clickable', border: true, on_click: { action: 'call', function: 'open' },
    })} />);
    const card = clickable.querySelector('.surface-interactive') as HTMLElement;
    expect(card).toBeTruthy();
    expect(card.className).toContain('surface-raised');
  });

  it('wraps tabular data in the same bordered surface', () => {
    const { container } = render(<DeclarativeRenderer node={node('DataTable', {
      columns: [{ key: 'name', label: 'Name' }],
      rows: [{ id: '1', name: 'EU node' }],
    })} />);
    expect(container.querySelector('.surface')).toBeTruthy();
    expect(screen.getByText('EU node')).toBeTruthy();
  });

  it('uses one hairline colour for every divider in the kit', () => {
    const files = ['DGraph.tsx', 'DList.tsx', 'DTabs.tsx', 'Paginator.tsx', 'DDataTable.tsx', 'DCard.tsx', 'CodeBlock.tsx'];
    for (const file of files) {
      const source = readFileSync(resolve(here, file), 'utf8');
      expect(source, `${file} must not use opacity-modified hairlines`).not.toMatch(/border-hair\/\d+/);
    }
  });

  it('keeps the dark hairline lighter than the card fill so it stays visible', () => {
    const tokens = readFileSync(resolve(here, '../../vendor/design-tokens/tokens.css'), 'utf8');
    const darkBlocks = tokens.split(/(?=:root|@media)/).filter((block) => {
      const m = block.match(/--imp-color-surface-2:\s*([^;]+);/);
      return Boolean(m && unwrapBaseColor(m[1]) === 'var(--imp-gray-800)');
    });
    expect(darkBlocks.length).toBeGreaterThan(0);
    for (const block of darkBlocks) {
      const match = block.match(/--imp-color-border-subtle:\s*([^;]+);/);
      expect(match).toBeTruthy();
      expect(unwrapBaseColor(match![1])).not.toBe('var(--imp-gray-800)');
    }
  });

  it('defines elevation and sheen so cards read as objects, not rectangles', () => {
    const utilities = readFileSync(resolve(here, '../../vendor/design-tokens/semantic-utilities.css'), 'utf8');
    expect(utilities).toContain('.surface-raised');
    expect(utilities).toContain('.surface-overlay');
    expect(utilities).toContain('.surface-interactive');
    expect(utilities).toMatch(/\.surface[\s\S]{0,800}min-width:\s*0/);
  });
});
