'use client';

import React, { useState } from 'react';
import type { UIComponent } from '../types';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg';

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: 'w-6 h-6 text-xs',
  sm: 'w-8 h-8 text-sm',
  md: 'w-10 h-10 text-base',
  lg: 'w-14 h-14 text-xl',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

const AVATAR_TONES = [
  { bg: 'var(--imp-board-blue-bg)', fg: 'var(--imp-board-blue-ink)', border: 'var(--imp-board-blue-border)' },
  { bg: 'var(--imp-board-violet-bg)', fg: 'var(--imp-board-violet-ink)', border: 'var(--imp-board-violet-border)' },
  { bg: 'var(--imp-board-green-bg)', fg: 'var(--imp-board-green-ink)', border: 'var(--imp-board-green-border)' },
  { bg: 'var(--imp-board-amber-bg)', fg: 'var(--imp-board-amber-ink)', border: 'var(--imp-board-amber-border)' },
  { bg: 'var(--imp-board-red-bg)', fg: 'var(--imp-board-red-ink)', border: 'var(--imp-board-red-border)' },
  { bg: 'var(--imp-board-gray-bg)', fg: 'var(--imp-board-gray-ink)', border: 'var(--imp-board-gray-border)' },
] as const;

function toneFromName(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) & 0xfffffff;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

export const DAvatar: UIComponent = ({ node }) => {
  const {
    src,
    name = '',
    fallback = '',
    size = 'md',
    shape = 'circle',
  } = node.props as {
    src?: string;
    name?: string;
    fallback?: string;
    size?: AvatarSize;
    shape?: 'circle' | 'square';
  };

  const [imgError, setImgError] = useState(false);
  const displayName = name || fallback || '?';
  const sizeClass = SIZE_CLASSES[size] ?? SIZE_CLASSES.md;
  const shapeClass = shape === 'square' ? 'rounded-md' : 'rounded-full';
  const tone = toneFromName(displayName);
  const showImage = src && !imgError;

  return (
    <div className={`${sizeClass} ${shapeClass} flex items-center justify-center flex-shrink-0 overflow-hidden select-none`}>
      {showImage ? (
        <img src={src} alt={displayName} className="w-full h-full object-cover" onError={() => setImgError(true)} />
      ) : (
        <div
          className={`w-full h-full ${shapeClass} border flex items-center justify-center font-semibold`}
          style={{ backgroundColor: tone.bg, color: tone.fg, borderColor: tone.border }}
        >
          {getInitials(displayName)}
        </div>
      )}
    </div>
  );
};
