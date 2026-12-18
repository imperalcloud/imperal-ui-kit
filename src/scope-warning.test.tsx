import { cleanup, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ImperalUIProvider } from './ImperalUIProvider';
import { HeaderBar } from './parts/components/HeaderBar';
import { resetImperalScopeWarning, SCOPE_WARNING } from './scopeCheck';

beforeEach(() => resetImperalScopeWarning());
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  document.body.className = '';
});

describe('the .imperal-ui scope warning (0.11.0)', () => {
  it('warns once per page in development when a kit root has no .imperal-ui ancestor', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<HeaderBar left="a" right="b" />);
    render(<HeaderBar left="c" right="d" />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(SCOPE_WARNING);
    expect(SCOPE_WARNING).toContain('<body class="imperal-ui">');
  });

  it('stays quiet under a .imperal-ui ancestor, and inside the provider', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    document.body.className = 'imperal-ui';
    render(<HeaderBar left="a" right="b" />);
    document.body.className = '';
    render(<ImperalUIProvider><HeaderBar left="a" right="b" /></ImperalUIProvider>);
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns for a provider with asChild when the page has no scope', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<ImperalUIProvider asChild><span>x</span></ImperalUIProvider>);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('stays quiet in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<HeaderBar left="a" right="b" />);
    expect(warn).not.toHaveBeenCalled();
  });

  it('renders on the server without touching document', () => {
    vi.stubEnv('NODE_ENV', 'development');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const html = renderToString(<HeaderBar left="a" right="b" />);
    expect(html).toContain('a');
    expect(warn).not.toHaveBeenCalled();
  });
});
