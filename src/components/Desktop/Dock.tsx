import React, { useState } from 'react';
import { DockProps } from './types';

export const Dock: React.FC<DockProps> = ({
  items,
  position = 'bottom',
  className = '',
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const positionClasses =
    position === 'bottom'
      ? 'bottom-2 left-1/2 -translate-x-1/2'
      : position === 'top'
      ? 'top-2 left-1/2 -translate-x-1/2'
      : position === 'left'
      ? 'left-2 top-1/2 -translate-y-1/2 flex-col'
      : 'right-2 top-1/2 -translate-y-1/2 flex-col';

  return (
    <div
      className={`fixed ${positionClasses} z-40 flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-zinc-900/80 backdrop-blur-xl border border-zinc-700/60 shadow-2xl transition-all ${className}`}
    >
      {items.map((item, index) => {
        const isHovered = hoveredIndex === index;
        const isNeighbor =
          hoveredIndex !== null && Math.abs(hoveredIndex - index) === 1;

        const scale = isHovered ? 'scale-125 -translate-y-1' : isNeighbor ? 'scale-110' : 'scale-100';

        return (
          <div
            key={item.id}
            className="relative flex flex-col items-center group"
            onMouseEnter={() => setHoveredIndex(index)}
            onMouseLeave={() => setHoveredIndex(null)}
          >
            {/* Tooltip */}
            <div className="absolute -top-8 px-2 py-0.5 rounded text-[11px] font-medium bg-zinc-800 text-zinc-100 border border-zinc-700 shadow-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
              {item.title}
            </div>

            {/* Icon Button */}
            <button
              type="button"
              onClick={item.onClick}
              aria-label={item.title}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 ease-out focus:outline-none ${scale} ${
                item.isFocused
                  ? 'bg-blue-600/30 text-blue-200 ring-1 ring-blue-400/50'
                  : 'bg-zinc-800/80 text-zinc-300 hover:bg-zinc-700/80 hover:text-white'
              }`}
            >
              {item.icon}
            </button>

            {/* Active Running Indicator Dot */}
            <div
              className={`mt-1 w-1 h-1 rounded-full transition-all ${
                item.isOpen ? 'bg-blue-400 shadow-[0_0_6px_rgba(96,165,250,0.8)]' : 'bg-transparent'
              }`}
            />
          </div>
        );
      })}
    </div>
  );
};
