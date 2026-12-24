import React__default from 'react';

interface HiveAtmosphereProps {
    className?: string;
    /** 'fixed' covers the viewport (a page backdrop); 'absolute' fills the nearest positioned parent. */
    position?: 'fixed' | 'absolute';
    /** 'calm' = the imperal.io page budget (6 packets); 'rich' = all 12, for a hero or the sign-in portal. */
    density?: 'calm' | 'rich';
}
declare function HiveAtmosphere({ className, position, density }: HiveAtmosphereProps): React__default.JSX.Element;

export { HiveAtmosphere as H, type HiveAtmosphereProps as a };
