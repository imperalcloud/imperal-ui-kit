import React from 'react';
import { D as DeclarativeRendererProps } from './DeclarativeRenderer-DZD7hvw8.js';
import './types-public.js';
import './ImperalUIProvider-BL0qxvgw.js';

interface LazyDeclarativeRendererProps extends DeclarativeRendererProps {
    fallback?: React.ReactNode;
}
/**
 * Opt-in split renderer for hosts that prioritise a small initial JavaScript payload.
 * The complete canonical renderer is loaded on demand, preserving provider, registry,
 * error-boundary and action semantics rather than maintaining a second render path.
 */
declare function LazyDeclarativeRenderer({ fallback, ...props }: LazyDeclarativeRendererProps): React.JSX.Element;

export { LazyDeclarativeRenderer, type LazyDeclarativeRendererProps };
