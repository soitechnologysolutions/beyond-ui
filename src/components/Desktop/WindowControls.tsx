import React from 'react';
import { Minus, Square, Copy, X, ArrowLeftToLine, ArrowRightToLine } from 'lucide-react';
import { WindowControlsProps } from './types';

export const WindowControls: React.FC<WindowControlsProps> = ({
  displayMode,
  onMinimize,
  onMaximize,
  onClose,
  onSnapLeft,
  onSnapRight,
  controlsStyle = 'windows',
  className = '',
}) => {
  const isMax = displayMode === 'maximized';

  if (controlsStyle === 'mac') {
    return (
      <div className={`flex items-center gap-1.5 px-2 ${className}`}>
        {onClose && (
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="w-3 h-3 rounded-full bg-rose-500 hover:bg-rose-600 transition-colors flex items-center justify-center text-rose-950 opacity-80 hover:opacity-100"
          >
            <X className="w-2 h-2 opacity-0 hover:opacity-100 transition-opacity" />
          </button>
        )}
        {onMinimize && (
          <button
            type="button"
            aria-label="Minimize"
            onClick={onMinimize}
            className="w-3 h-3 rounded-full bg-amber-500 hover:bg-amber-600 transition-colors flex items-center justify-center text-amber-950 opacity-80 hover:opacity-100"
          >
            <Minus className="w-2 h-2 opacity-0 hover:opacity-100 transition-opacity" />
          </button>
        )}
        {onMaximize && (
          <button
            type="button"
            aria-label="Maximize or Restore"
            onClick={onMaximize}
            className="w-3 h-3 rounded-full bg-emerald-500 hover:bg-emerald-600 transition-colors flex items-center justify-center text-emerald-950 opacity-80 hover:opacity-100"
          >
            <Square className="w-2 h-2 opacity-0 hover:opacity-100 transition-opacity" />
          </button>
        )}
      </div>
    );
  }

  // Windows / Linux clean style
  return (
    <div className={`flex items-center gap-0.5 ${className}`}>
      {onSnapLeft && (
        <button
          type="button"
          aria-label="Snap Left"
          title="Snap Left"
          onClick={onSnapLeft}
          className="p-1 rounded text-gray-400 hover:text-gray-200 hover:bg-white/10 transition-colors"
        >
          <ArrowLeftToLine className="w-3.5 h-3.5" />
        </button>
      )}
      {onSnapRight && (
        <button
          type="button"
          aria-label="Snap Right"
          title="Snap Right"
          onClick={onSnapRight}
          className="p-1 rounded text-gray-400 hover:text-gray-200 hover:bg-white/10 transition-colors"
        >
          <ArrowRightToLine className="w-3.5 h-3.5" />
        </button>
      )}
      {onMinimize && (
        <button
          type="button"
          aria-label="Minimize"
          title="Minimize"
          onClick={onMinimize}
          className="p-1 rounded text-gray-400 hover:text-gray-200 hover:bg-white/10 transition-colors"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
      )}
      {onMaximize && (
        <button
          type="button"
          aria-label={isMax ? 'Restore' : 'Maximize'}
          title={isMax ? 'Restore' : 'Maximize'}
          onClick={onMaximize}
          className="p-1 rounded text-gray-400 hover:text-gray-200 hover:bg-white/10 transition-colors"
        >
          {isMax ? <Copy className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
        </button>
      )}
      {onClose && (
        <button
          type="button"
          aria-label="Close"
          title="Close"
          onClick={onClose}
          className="p-1 rounded text-gray-400 hover:text-white hover:bg-rose-600/80 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
