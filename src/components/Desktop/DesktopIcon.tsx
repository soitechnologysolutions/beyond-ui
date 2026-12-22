import React from 'react';
import { DesktopIconProps } from './types';

export const DesktopIcon: React.FC<DesktopIconProps> = ({
  id,
  title,
  icon,
  isSelected,
  onSelect,
  onDoubleClick,
  className = '',
}) => {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.(id);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onDoubleClick?.(id);
      }}
      className={`group flex flex-col items-center justify-center w-20 h-22 p-2 rounded-lg transition-all focus:outline-none ${
        isSelected
          ? 'bg-blue-500/20 ring-1 ring-blue-400/50 backdrop-blur-sm'
          : 'hover:bg-white/10 hover:backdrop-blur-sm'
      } ${className}`}
    >
      <div className="w-10 h-10 rounded-xl bg-zinc-800/80 border border-zinc-700/60 shadow-md flex items-center justify-center text-zinc-100 group-hover:scale-105 transition-transform">
        {icon}
      </div>
      <span className="mt-1.5 text-[11px] font-medium text-zinc-200 text-center leading-tight line-clamp-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
        {title}
      </span>
    </button>
  );
};
