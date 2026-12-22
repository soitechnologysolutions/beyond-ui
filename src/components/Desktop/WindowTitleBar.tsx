import React from 'react';
import { WindowTitleBarProps } from './types';
import { WindowControls } from './WindowControls';

export const WindowTitleBar: React.FC<WindowTitleBarProps> = ({
  title,
  icon,
  displayMode,
  isFocused,
  onMinimize,
  onMaximize,
  onClose,
  onSnapLeft,
  onSnapRight,
  headerActions,
  onPointerDown,
  controlsStyle = 'windows',
  className = '',
}) => {
  return (
    <div
      onPointerDown={onPointerDown}
      className={`h-9 px-3 flex items-center justify-between select-none cursor-move border-b transition-colors ${
        isFocused
          ? 'bg-zinc-800/95 border-zinc-700/80 text-zinc-100'
          : 'bg-zinc-900/90 border-zinc-800/80 text-zinc-400'
      } ${className}`}
    >
      {/* Left Area: Icon & Title (or Mac Controls) */}
      <div className="flex items-center gap-2 min-w-0 pr-2">
        {controlsStyle === 'mac' && (
          <WindowControls
            displayMode={displayMode}
            onMinimize={onMinimize}
            onMaximize={onMaximize}
            onClose={onClose}
            controlsStyle="mac"
          />
        )}
        {icon && <span className="flex-shrink-0 text-zinc-400">{icon}</span>}
        <span className="text-xs font-semibold truncate tracking-tight">{title}</span>
      </div>

      {/* Right Area: Contextual Action Slots & Window Controls */}
      <div
        className="flex items-center gap-1 flex-shrink-0"
        onPointerDown={(e) => e.stopPropagation()}
      >
        {headerActions}
        {controlsStyle === 'windows' && (
          <WindowControls
            displayMode={displayMode}
            onMinimize={onMinimize}
            onMaximize={onMaximize}
            onClose={onClose}
            onSnapLeft={onSnapLeft}
            onSnapRight={onSnapRight}
            controlsStyle="windows"
          />
        )}
      </div>
    </div>
  );
};
