import React from 'react';

export interface DesktopNotificationItem {
  id: string;
  sourceApp?: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'error' | 'success';
  isRead: boolean;
  actionUrl?: string;
  createdAt: string;
}

export interface QuickToggleState {
  dnd: boolean;
  darkMode: boolean;
  soundMuted: boolean;
  kioskLocked: boolean;
}

export interface NotificationCenterDrawerProps {
  isOpen: boolean;
  notifications: DesktopNotificationItem[];
  quickToggles?: QuickToggleState;
  onToggleQuickSetting?: (key: keyof QuickToggleState) => void;
  onMarkAsRead?: (id: string) => void;
  onMarkAllAsRead?: () => void;
  onClearAll?: () => void;
  onClose?: () => void;
  onActionClick?: (notification: DesktopNotificationItem) => void;
  className?: string;
}

export const NotificationCenterDrawer: React.FC<NotificationCenterDrawerProps> = ({
  isOpen,
  notifications = [],
  quickToggles = {
    dnd: false,
    darkMode: true,
    soundMuted: false,
    kioskLocked: false,
  },
  onToggleQuickSetting,
  onMarkAsRead,
  onMarkAllAsRead,
  onClearAll,
  onClose,
  onActionClick,
  className = '',
}) => {
  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'error':
        return <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" title="Error" />;
      case 'warning':
        return <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" title="Warning" />;
      case 'success':
        return <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Success" />;
      default:
        return <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0" title="Info" />;
    }
  };

  return (
    <div
      className={`absolute top-0 right-0 bottom-0 w-80 sm:w-96 bg-zinc-900/95 backdrop-blur-md border-l border-zinc-800 shadow-2xl z-50 flex flex-col font-sans select-none text-zinc-100 ${className}`}
      data-testid="notification-center-drawer"
    >
      {/* Drawer Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-zinc-950/60">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-zinc-100">Notification Center</h2>
          {unreadCount > 0 && (
            <span
              className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-emerald-600 text-white"
              data-testid="unread-badge"
            >
              {unreadCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && onMarkAllAsRead && (
            <button
              type="button"
              onClick={onMarkAllAsRead}
              className="text-[11px] text-zinc-400 hover:text-zinc-200 transition-colors"
              data-testid="mark-all-read-btn"
            >
              Mark read
            </button>
          )}
          {notifications.length > 0 && onClearAll && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-[11px] text-zinc-400 hover:text-red-400 transition-colors"
              data-testid="clear-all-notifications-btn"
            >
              Clear all
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-zinc-400 hover:text-zinc-100 rounded hover:bg-zinc-800 transition-colors ml-1"
              data-testid="close-drawer-btn"
              title="Close Panel"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Quick Settings Toggles Bar */}
      <div className="p-3 bg-zinc-950/40 border-b border-zinc-800/80">
        <div className="grid grid-cols-4 gap-2 text-center text-xs">
          <button
            type="button"
            onClick={() => onToggleQuickSetting && onToggleQuickSetting('dnd')}
            className={`p-2 rounded-lg border transition-colors flex flex-col items-center gap-1 ${
              quickToggles.dnd
                ? 'bg-purple-950/60 border-purple-700 text-purple-300'
                : 'bg-zinc-800/70 border-zinc-700/60 text-zinc-400 hover:text-zinc-200'
            }`}
            data-testid="toggle-dnd"
          >
            <span className="text-base">🌙</span>
            <span className="text-[10px] font-medium">DND</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleQuickSetting && onToggleQuickSetting('darkMode')}
            className={`p-2 rounded-lg border transition-colors flex flex-col items-center gap-1 ${
              quickToggles.darkMode
                ? 'bg-emerald-950/60 border-emerald-700 text-emerald-300'
                : 'bg-zinc-800/70 border-zinc-700/60 text-zinc-400 hover:text-zinc-200'
            }`}
            data-testid="toggle-darkmode"
          >
            <span className="text-base">✨</span>
            <span className="text-[10px] font-medium">Dark</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleQuickSetting && onToggleQuickSetting('soundMuted')}
            className={`p-2 rounded-lg border transition-colors flex flex-col items-center gap-1 ${
              quickToggles.soundMuted
                ? 'bg-amber-950/60 border-amber-700 text-amber-300'
                : 'bg-zinc-800/70 border-zinc-700/60 text-zinc-400 hover:text-zinc-200'
            }`}
            data-testid="toggle-sound"
          >
            <span className="text-base">{quickToggles.soundMuted ? '🔇' : '🔔'}</span>
            <span className="text-[10px] font-medium">Sound</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleQuickSetting && onToggleQuickSetting('kioskLocked')}
            className={`p-2 rounded-lg border transition-colors flex flex-col items-center gap-1 ${
              quickToggles.kioskLocked
                ? 'bg-red-950/60 border-red-700 text-red-300'
                : 'bg-zinc-800/70 border-zinc-700/60 text-zinc-400 hover:text-zinc-200'
            }`}
            data-testid="toggle-kiosk"
          >
            <span className="text-base">{quickToggles.kioskLocked ? '🔒' : '🔓'}</span>
            <span className="text-[10px] font-medium">Kiosk</span>
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {notifications.length === 0 ? (
          <div className="h-48 flex flex-col items-center justify-center text-center text-zinc-500 gap-2">
            <svg className="w-8 h-8 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            <p className="text-xs">No notifications right now</p>
          </div>
        ) : (
          notifications.map((item) => (
            <div
              key={item.id}
              onClick={() => onMarkAsRead && !item.isRead && onMarkAsRead(item.id)}
              className={`p-3 rounded-lg border transition-all text-left relative ${
                item.isRead
                  ? 'bg-zinc-900/40 border-zinc-800/60 text-zinc-400'
                  : 'bg-zinc-800/80 border-zinc-700/80 text-zinc-100 shadow-sm'
              }`}
              data-testid={`notification-item-${item.id}`}
            >
              <div className="flex items-start justify-between gap-2 mb-1">
                <div className="flex items-center gap-1.5">
                  {getSeverityBadge(item.severity)}
                  <span className="text-xs font-semibold text-zinc-200">{item.title}</span>
                </div>
                <span className="text-[10px] text-zinc-500 shrink-0">{formatTime(item.createdAt)}</span>
              </div>

              <p className="text-xs text-zinc-300 leading-relaxed mb-2">{item.message}</p>

              <div className="flex items-center justify-between text-[11px]">
                {item.sourceApp && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] bg-zinc-800 text-zinc-400 border border-zinc-700/60 font-mono">
                    {item.sourceApp}
                  </span>
                )}

                {item.actionUrl && onActionClick && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onActionClick(item);
                    }}
                    className="text-emerald-400 hover:text-emerald-300 font-medium underline text-xs"
                    data-testid={`notification-action-${item.id}`}
                  >
                    Open View →
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
