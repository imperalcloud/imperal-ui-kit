import { cleanup, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { Switch, type SwitchTone } from './controls';

afterEach(() => cleanup());

const here = dirname(fileURLToPath(import.meta.url));

describe('switch tones and the inline veil (0.10.0)', () => {
  it('Switch is primary by default and fills its tone only when on', () => {
    const { rerender } = render(<Switch aria-label="Notifications" checked />);
    const track = screen.getByRole('switch', { name: 'Notifications' });
    expect(track.getAttribute('data-tone')).toBe('primary');
    expect(track.className).toContain('bg-primary');

    const fills: Record<SwitchTone, string> = { primary: 'bg-primary', warning: 'bg-warning-fill', danger: 'bg-danger-fill' };
    for (const tone of ['warning', 'danger'] as const) {
      rerender(<Switch aria-label="Notifications" tone={tone} checked />);
      expect(track.getAttribute('data-tone')).toBe(tone);
      expect(track.className).toContain(fills[tone]);
      expect(track.className).not.toContain('bg-primary');
      rerender(<Switch aria-label="Notifications" tone={tone} checked={false} />);
      expect(track.className).toContain('bg-raised');
      expect(track.className).not.toContain(fills[tone]);
    }
  });

  it('.scrim-inline is the .scrim veil placed absolutely inside its box', () => {
    const css = readFileSync(resolve(here, '../vendor/design-tokens/semantic-utilities.css'), 'utf8');
    const block = (name: string) => css.match(new RegExp(`\\.${name}\\s*\\{([^}]*)\\}`))?.[1] ?? '';
    const scrim = block('scrim');
    const inline = block('scrim-inline');
    expect(scrim).toContain('position: fixed');
    expect(inline).toContain('position: absolute');
    expect(inline).toContain('inset: 0');
    const look = (body: string) => body.split(';').map((d) => d.trim()).filter((d) => d && !d.startsWith('position')).sort();
    expect(look(inline)).toEqual(look(scrim));
  });
});
