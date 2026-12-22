import React from 'react';
import { AdaptiveStageViewProps } from './types';

export const AdaptiveStageView: React.FC<AdaptiveStageViewProps> = ({
  windows = [],
  activeWindowId,
  onSelectWindow,
  onCloseWindow,
  onExitStageMode,
  children,
  className = '',
}) => {
  const activeWindow = windows.find((w) => w.id === activeWindowId) || windows[0];

  return (
    <div className={`relative w-full h-full flex flex-col md:flex-row bg-background overflow-hidden ${className}`}>
      {/* Stage Navigation Rail (Side on tablet/desktop, bottom on mobile) */}
      <div className="w-full md:w-56 shrink-0 bg-surface/80 backdrop-blur-md border-b md:border-b-0 md:border-r border-border/50 flex md:flex-col justify-between p-2.5 z-20 gap-2">
        <div className="flex md:flex-col items-center md:items-stretch gap-1.5 overflow-x-auto md:overflow-y-auto no-scrollbar flex-1">
          <div className="hidden md:flex items-center justify-between px-2 py-1 mb-1 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            <span>Stage Apps</span>
            <span className="px-1.5 py-0.2 rounded-full bg-primary/10 text-primary text-[10px]">
              {windows.length}
            </span>
          </div>

          {windows.map((win) => {
            const isActive = win.id === activeWindow?.id;
            return (
              <div
                key={win.id}
                onClick={() => onSelectWindow(win.id)}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer transition-all ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-foreground hover:bg-surface-muted/80'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  {win.icon ? (
                    <span className="shrink-0">{win.icon}</span>
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-primary/60 shrink-0" />
                  )}
                  <span className="truncate">{win.title}</span>
                </div>

                {onCloseWindow && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseWindow(win.id);
                    }}
                    className={`p-1 rounded-md opacity-60 hover:opacity-100 transition-opacity ${
                      isActive ? 'hover:bg-primary-foreground/20' : 'hover:bg-surface-muted'
                    }`}
                    title="Close Window"
                  >
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            );
          })}

          {windows.length === 0 && (
            <div className="px-3 py-4 text-center text-xs text-muted-foreground">
              No active applications.
            </div>
          )}
        </div>

        {/* Exit Stage Mode / Switch to Floating Canvas */}
        {onExitStageMode && (
          <div className="shrink-0 pt-2 border-t border-border/40">
            <button
              type="button"
              onClick={onExitStageMode}
              className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border hover:bg-surface-muted text-foreground text-xs font-medium transition-colors"
              title="Switch to Multi-Window Floating Desktop"
            >
              <svg className="w-3.5 h-3.5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
                />
              </svg>
              <span className="hidden md:inline">Floating Mode</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Stage Stage Canvas */}
      <div className="flex-1 flex flex-col min-w-0 bg-surface/40 overflow-hidden relative">
        {activeWindow ? (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            {/* Stage Titlebar */}
            <div className="px-4 py-2.5 bg-surface-muted/40 border-b border-border/50 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                {activeWindow.icon && <span className="shrink-0">{activeWindow.icon}</span>}
                <span className="text-xs font-semibold text-foreground truncate">{activeWindow.title}</span>
              </div>

              <div className="flex items-center gap-1">
                {onCloseWindow && (
                  <button
                    type="button"
                    onClick={() => onCloseWindow(activeWindow.id)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/10 text-muted-foreground hover:text-rose-500 transition-colors"
                    title="Close Window"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            </div>

            {/* Stage Content */}
            <div className="flex-1 relative overflow-auto">
              {children}
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-muted-foreground">
            <p className="text-sm font-medium">Stage is empty</p>
            <p className="text-xs opacity-75 mt-1">Open an application from the launcher or taskbar.</p>
          </div>
        )}
      </div>
    </div>
  );
};
