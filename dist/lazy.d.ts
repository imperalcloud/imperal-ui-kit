import React__default from 'react';
import { D as DeclarativeRendererProps } from './DeclarativeRenderer-DzRV32QL.js';
import './types-public.js';
import './ImperalUIProvider-Blkb_PKb.js';
import './effects-Bq9ZzMLg.js';

interface LazyDeclarativeRendererProps extends DeclarativeRendererProps {
    fallback?: React__default.ReactNode;
}
/**
 * Opt-in split renderer for hosts that prioritise a small initial JavaScript payload.
 * The complete canonical renderer is loaded on demand, preserving provider, registry,
 * error-boundary and action semantics rather than maintaining a second render path.
 */
declare function LazyDeclarativeRenderer({ fallback, ...props }: LazyDeclarativeRendererProps): React__default.JSX.Element;

export { LazyDeclarativeRenderer, type LazyDeclarativeRendererProps };
