import React from 'react';
import { KioskLockdownBannerProps } from './types';

export const KioskLockdownBanner: React.FC<KioskLockdownBannerProps> = ({
  isKioskActive,
  tenantName = 'Enterprise Workstation',
  whitelistedAppNames = ['POS Checkout', 'Inventory Scan'],
  onAdminExitRequest,
  className = '',
}) => {
  if (!isKioskActive) return null;

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`fixed top-0 left-0 right-0 z-[9990] flex items-center justify-between px-4 py-2 bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 text-slate-950 font-medium text-xs shadow-lg border-b border-amber-400 select-none ${className}`}
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-2.5 w-2.5 rounded-full bg-slate-950 animate-ping" />
        <span className="font-bold tracking-wider uppercase bg-slate-950 text-amber-300 px-2 py-0.5 rounded text-[10px]">
          KIOSK LOCKDOWN
        </span>
        <span className="font-semibold">{tenantName}:</span>
        <span className="text-slate-900 hidden sm:inline">
          Restricted to [{whitelistedAppNames.join(', ')}]
        </span>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-[11px] text-slate-900 font-semibold hidden md:inline">
          Arbitrary window spawning & desktop menus disabled
        </span>
        {onAdminExitRequest && (
          <button
            type="button"
            onClick={onAdminExitRequest}
            className="px-3 py-1 bg-slate-950 text-amber-300 hover:bg-slate-900 hover:text-amber-200 text-xs font-bold rounded shadow transition-all"
          >
            Admin Unlock
          </button>
        )}
      </div>
    </div>
  );
};
