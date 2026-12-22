import React from 'react';
import { DesktopCanvasProps } from './types';

export const DesktopCanvas: React.FC<DesktopCanvasProps> = ({
  wallpaperUrl,
  wallpaperPreset = 'nebula',
  children,
  onContextMenu,
  className = '',
}) => {
  let bgClasses = 'bg-gradient-to-br from-slate-950 via-zinc-900 to-indigo-950';

  if (wallpaperPreset === 'slate') {
    bgClasses = 'bg-gradient-to-br from-zinc-900 via-slate-900 to-zinc-950';
  } else if (wallpaperPreset === 'cyber') {
    bgClasses = 'bg-gradient-to-br from-fuchsia-950 via-slate-950 to-cyan-950';
  } else if (wallpaperPreset === 'ocean') {
    bgClasses = 'bg-gradient-to-br from-blue-950 via-slate-900 to-teal-950';
  } else if (wallpaperPreset === 'nordic') {
    bgClasses = 'bg-gradient-to-br from-slate-100 via-sky-50 to-zinc-200 dark:from-slate-900 dark:to-zinc-950';
  }

  const customStyle: React.CSSProperties = wallpaperUrl
    ? {
        backgroundImage: `url(${wallpaperUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : {};

  return (
    <div
      onContextMenu={onContextMenu}
      style={customStyle}
      className={`relative w-full h-full overflow-hidden select-none ${bgClasses} ${className}`}
    >
      {/* Subtle Grid Accent Pattern */}
      <div className="absolute inset-0 opacity-[0.03] bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />

      {/* Main Workspace Layer */}
      <div className="relative w-full h-full z-10">{children}</div>
    </div>
  );
};
