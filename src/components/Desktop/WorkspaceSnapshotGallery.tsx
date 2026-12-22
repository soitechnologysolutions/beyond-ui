import React from 'react';
import { WorkspaceSnapshotDefinition } from './types';

export interface WorkspaceSnapshotGalleryProps {
  snapshots: WorkspaceSnapshotDefinition[];
  activeSnapshotId?: string | null;
  onApplySnapshot?: (snapshot: WorkspaceSnapshotDefinition) => void;
  onDeleteSnapshot?: (snapshotId: string) => void;
  className?: string;
  emptyMessage?: string;
}

export const WorkspaceSnapshotGallery: React.FC<WorkspaceSnapshotGalleryProps> = ({
  snapshots,
  activeSnapshotId,
  onApplySnapshot,
  onDeleteSnapshot,
  className = '',
  emptyMessage = 'No saved workspace snapshots available.',
}) => {
  if (snapshots.length === 0) {
    return (
      <div className={`p-8 text-center text-sm text-slate-400 border border-dashed border-slate-700/60 rounded-xl ${className}`}>
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 gap-3.5 ${className}`}>
      {snapshots.map((snap) => {
        const isActive = activeSnapshotId === snap.id;
        const windowCount = snap.windows?.length || 0;

        return (
          <div
            key={snap.id}
            className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
              isActive
                ? 'bg-primary-950/30 border-primary-500/80 ring-1 ring-primary-500/40'
                : 'bg-slate-900/60 border-slate-800 hover:border-slate-700/80 hover:bg-slate-800/40'
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-slate-100 truncate">
                  {snap.name}
                </h4>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-teal-400 font-semibold border border-slate-700/60 shrink-0">
                  {windowCount} {windowCount === 1 ? 'window' : 'windows'}
                </span>
              </div>
              {snap.description && (
                <p className="mt-1 text-[11px] text-slate-400 line-clamp-2">
                  {snap.description}
                </p>
              )}

              {/* Windows Preview Chips */}
              <div className="mt-2.5 flex flex-wrap gap-1">
                {snap.windows?.slice(0, 4).map((w, idx) => (
                  <span
                    key={`${w.appId}-${idx}`}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-300 border border-slate-700/40 truncate max-w-[120px]"
                  >
                    {w.title || w.appId}
                  </span>
                ))}
                {windowCount > 4 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800/50 text-slate-500">
                    +{windowCount - 4} more
                  </span>
                )}
              </div>
            </div>

            {/* Actions Footer */}
            <div className="pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
              <span className="text-[10px] text-slate-500">
                {new Date(snap.createdAt).toLocaleDateString()}
              </span>

              <div className="flex items-center gap-1.5">
                {onDeleteSnapshot && (
                  <button
                    type="button"
                    onClick={() => onDeleteSnapshot(snap.id)}
                    className="px-2 py-1 text-[11px] font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 rounded-lg transition-colors"
                  >
                    Delete
                  </button>
                )}
                {onApplySnapshot && (
                  <button
                    type="button"
                    onClick={() => onApplySnapshot(snap)}
                    className="px-2.5 py-1 text-[11px] font-semibold text-white bg-primary-600 hover:bg-primary-500 rounded-lg shadow-sm transition-colors"
                  >
                    Apply Layout
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
