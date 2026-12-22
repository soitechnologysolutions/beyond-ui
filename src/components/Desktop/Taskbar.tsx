import React, { useState, useEffect } from 'react';
import { TaskbarProps } from './types';
import { LayoutGrid, X } from 'lucide-react';

export const Taskbar: React.FC<TaskbarProps> = ({
  tabs,
  startLabel = 'Start',
  startIcon = <LayoutGrid className="w-4 h-4" />,
  onStartClick,
  systemTray,
  position = 'bottom',
  className = '',
}) => {
  const [timeStr, setTimeStr] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const posClass = position === 'bottom' ? 'bottom-0 border-t' : 'top-0 border-b';

  return (
    <div
      className={`fixed left-0 right-0 ${posClass} h-10 z-40 px-2.5 flex items-center justify-between bg-zinc-900/90 backdrop-blur-md border-zinc-800 text-zinc-100 select-none shadow-lg ${className}`}
    >
      {/* Left: Start / App Launcher Trigger */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onStartClick}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-800/80 hover:bg-zinc-700/80 text-xs font-semibold text-zinc-100 transition-colors focus:outline-none"
        >
          {startIcon}
          <span>{startLabel}</span>
        </button>

        {/* Separator */}
        <div className="w-px h-5 bg-zinc-800" />

        {/* Window Tabs List */}
        <div className="flex items-center gap-1 overflow-x-auto max-w-[calc(100vw-320px)] scrollbar-none">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              onClick={tab.onClick}
              className={`group flex items-center gap-2 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-all border max-w-[180px] ${
                tab.isFocused && !tab.isMinimized
                  ? 'bg-zinc-800 border-blue-500/40 text-white shadow-sm'
                  : tab.isMinimized
                  ? 'bg-zinc-900/60 border-zinc-800/60 text-zinc-500 hover:text-zinc-300'
                  : 'bg-zinc-900/80 border-zinc-800 text-zinc-300 hover:bg-zinc-800/60'
              }`}
            >
              {tab.icon && <span className="flex-shrink-0 text-zinc-400">{tab.icon}</span>}
              <span className="truncate">{tab.title}</span>
              {tab.onClose && (
                <button
                  type="button"
                  aria-label="Close Tab"
                  onClick={(e) => {
                    e.stopPropagation();
                    tab.onClose?.();
                  }}
                  className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-zinc-700 text-zinc-400 hover:text-white transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Right: System Tray & Live Clock */}
      <div className="flex items-center gap-3">
        {systemTray}
        <div className="text-xs font-medium text-zinc-300 font-mono px-1">
          {timeStr}
        </div>
      </div>
    </div>
  );
};
