import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

/** Webbee's face next to her answers - the same in chats and in agent feeds (owner 12-12). A white-label assistant
 *  passes its own picture and name (2026-12-17: the panel shows a tenant's own assistant, never Webbee's face). */
export const WebbeeAvatar: React.FC<{ size?: 'sm' | 'lg'; pulsing?: boolean; src?: string; name?: string }> = ({
  size = 'sm',
  pulsing = false,
  src = '/icons/webbee.png',
  name = 'Webbee',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => setImgFailed(false), [src]);
  const dim = size === 'lg' ? 'h-14 w-14' : 'h-7 w-7';
  const iconDim = size === 'lg' ? 'h-7 w-7' : 'h-3.5 w-3.5';
  return (
    <div
      className={`${dim} rounded-full overflow-hidden bg-primary/14 border border-primary/35 flex items-center justify-center text-primary shrink-0 shadow-xs ${
 pulsing ? 'ring-2 ring-primary/40 animate-pulse' : ''
 }`}
    >
      {imgFailed ? (
        <Sparkles className={iconDim} />
      ) : (
        <img
          src={src}
          alt={name}
          className="h-full w-full object-cover"
          onError={() => setImgFailed(true)}
        />
      )}
    </div>
  );
};
