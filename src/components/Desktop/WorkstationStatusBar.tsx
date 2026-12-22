import React from 'react';

export type WorkstationSyncStatus = 'synced' | 'syncing' | 'offline' | 'error';

export interface WorkstationStatusBarProps {
  deviceName?: string;
  profileName?: string;
  syncStatus: WorkstationSyncStatus;
  lastSyncedAt?: Date | number | null;
  pendingSyncCount?: number;
  onTriggerSync?: () => void;
  className?: string;
  compact?: boolean;
}

export const WorkstationStatusBar: React.FC<WorkstationStatusBarProps> = ({
  deviceName = 'Primary Terminal',
  profileName = 'Default Workstation',
  syncStatus,
  lastSyncedAt,
  pendingSyncCount = 0,
  onTriggerSync,
  className = '',
  compact = false,
}) => {
  const formatTime = (ts?: Date | number | null): string => {
    if (!ts) return 'Never';
    const date = typeof ts === 'number' ? new Date(ts) : ts;
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getStatusBadge = () => {
    switch (syncStatus) {
      case 'synced':
        return {
          color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
          dot: 'bg-emerald-500',
          label: 'Cloud Synced',
        };
      case 'syncing':
        return {
          color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
          dot: 'bg-blue-500 animate-pulse',
          label: 'Syncing...',
        };
      case 'offline':
        return {
          color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
          dot: 'bg-amber-500',
          label: pendingSyncCount > 0 ? `Offline (${pendingSyncCount} queued)` : 'Offline Mode',
        };
      case 'error':
        return {
          color: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
          dot: 'bg-rose-500',
          label: 'Sync Error',
        };
    }
  };

  const badge = getStatusBadge();

  if (compact) {
    return (
      <button
        type="button"
        onClick={onTriggerSync}
        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border transition-colors hover:opacity-80 focus:outline-none focus:ring-1 focus:ring-emerald-500/40 ${badge.color} ${className}`}
        title={`Workstation: ${profileName} (${deviceName}) | Last synced: ${formatTime(lastSyncedAt)}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
        <span>{badge.label}</span>
      </button>
    );
  }

  return (
    <div
      className={`flex items-center justify-between px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md shadow-sm text-xs text-slate-600 dark:text-slate-300 ${className}`}
    >
      <div className="flex items-center gap-2">
        <span className="font-semibold text-slate-800 dark:text-slate-200">{profileName}</span>
        <span className="text-[10px] text-slate-400 dark:text-slate-500">({deviceName})</span>
      </div>

      <div className="flex items-center gap-3">
        <div
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border ${badge.color}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
          <span>{badge.label}</span>
        </div>

        {lastSyncedAt && (
          <span className="text-[11px] text-slate-400 dark:text-slate-500">
            Synced {formatTime(lastSyncedAt)}
          </span>
        )}

        {onTriggerSync && (
          <button
            type="button"
            onClick={onTriggerSync}
            disabled={syncStatus === 'syncing'}
            className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors disabled:opacity-50"
          >
            Sync Now
          </button>
        )}
      </div>
    </div>
  );
};
