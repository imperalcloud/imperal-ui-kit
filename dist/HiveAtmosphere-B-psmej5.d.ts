import React__default from 'react';

interface HiveAtmosphereProps {
    className?: string;
    /** 'fixed' covers the viewport (a page backdrop); 'absolute' fills the nearest positioned parent. */
    position?: 'fixed' | 'absolute';
    /** 'calm' = the imperal.io page budget (6 packets); 'rich' = all 12, for a hero or the sign-in portal. */
    density?: 'calm' | 'rich';
    /** Explicitly disable all HiveAtmosphere SVG/animation/pointer-glow work (flat obsidian backdrop only). */
    disabled?: boolean;
}
declare function HiveAtmosphere({ className, position, density, disabled }: HiveAtmosphereProps): React__default.JSX.Element;

export { HiveAtmosphere as H, type HiveAtmosphereProps as a };
