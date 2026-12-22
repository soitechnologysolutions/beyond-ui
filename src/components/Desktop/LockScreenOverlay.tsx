import React, { useState, useEffect, useCallback } from 'react';
import { LockScreenOverlayProps } from './types';

export const LockScreenOverlay: React.FC<LockScreenOverlayProps> = ({
  isLocked,
  userName,
  userAvatar,
  tenantName,
  userRole,
  onUnlock,
  onSwitchUser,
  onLogout,
  className = '',
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Clock ticker
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Reset PIN when locked state changes
  useEffect(() => {
    if (isLocked) {
      setPin('');
      setError('');
      setIsSubmitting(false);
    }
  }, [isLocked]);

  const handleDigit = useCallback((d: string) => {
    setError('');
    setPin((prev) => (prev.length < 8 ? prev + d : prev));
  }, []);

  const handleBackspace = useCallback(() => {
    setError('');
    setPin((prev) => prev.slice(0, -1));
  }, []);

  const handleClear = useCallback(() => {
    setError('');
    setPin('');
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!pin.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setError('');
    try {
      const success = await onUnlock(pin);
      if (!success) {
        setError('Incorrect PIN or password');
        setPin('');
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication failed');
      setPin('');
    } finally {
      setIsSubmitting(false);
    }
  }, [pin, isSubmitting, onUnlock]);

  // Physical keyboard support
  useEffect(() => {
    if (!isLocked) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter') {
        handleSubmit();
      } else if (e.key === 'Escape') {
        handleClear();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLocked, handleDigit, handleBackspace, handleSubmit, handleClear]);

  if (!isLocked) return null;

  const timeString = currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const dateString = currentTime.toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Workstation Lock Screen"
      className={`fixed inset-0 z-[10000] flex flex-col items-center justify-between p-8 bg-zinc-950/85 backdrop-blur-2xl text-zinc-100 select-none animate-in fade-in duration-200 ${className}`}
    >
      {/* Top Clock and Date Header */}
      <div className="flex flex-col items-center mt-6">
        <div className="flex items-center gap-2 text-zinc-400 mb-2">
          <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          <span className="text-xs uppercase tracking-widest font-semibold text-zinc-300">Workstation Locked</span>
        </div>
        <h1 className="text-6xl md:text-7xl font-extralight tracking-tight font-mono text-zinc-50">{timeString}</h1>
        <p className="text-sm md:text-base text-zinc-400 font-medium mt-1">{dateString}</p>
      </div>

      {/* Center Auth Card */}
      <div className="flex flex-col items-center w-full max-w-sm px-6 py-6 bg-zinc-900/60 border border-zinc-800/80 rounded-2xl shadow-2xl backdrop-blur-md">
        {/* User Identity */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 border-2 border-zinc-700/80 flex items-center justify-center text-white text-xl font-bold shadow-lg overflow-hidden">
            {userAvatar ? (
              <img src={userAvatar} alt={userName} className="w-full h-full object-cover" />
            ) : (
              userName.charAt(0).toUpperCase()
            )}
          </div>
          <h2 className="text-lg font-semibold text-zinc-100 mt-2.5">{userName}</h2>
          <div className="flex items-center gap-1.5 mt-1">
            {tenantName && (
              <span className="px-2 py-0.5 text-[11px] rounded bg-zinc-800 text-zinc-300 font-medium border border-zinc-700/50">
                {tenantName}
              </span>
            )}
            {userRole && (
              <span className="px-2 py-0.5 text-[11px] rounded bg-blue-900/40 text-blue-300 font-medium border border-blue-700/40">
                {userRole}
              </span>
            )}
          </div>
        </div>

        {/* PIN Dots Indicator */}
        <div className="flex items-center gap-3 mb-4">
          {[0, 1, 2, 3].map((idx) => {
            const isFilled = pin.length > idx;
            return (
              <div
                key={idx}
                className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                  isFilled
                    ? 'bg-blue-500 scale-110 shadow-sm shadow-blue-500/50 ring-2 ring-blue-400/40'
                    : 'bg-zinc-800 border border-zinc-700'
                }`}
              />
            );
          })}
        </div>

        {/* Error Feedback */}
        {error && (
          <div className="flex items-center gap-1.5 text-xs text-rose-400 mb-3 animate-shake font-medium">
            <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2.5 w-full max-w-[240px] mb-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="h-11 rounded-xl bg-zinc-800/80 hover:bg-zinc-700/80 active:bg-zinc-600 text-lg font-semibold text-zinc-100 transition-colors border border-zinc-700/40 shadow-sm"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClear}
            className="h-11 rounded-xl bg-zinc-800/40 hover:bg-zinc-800 text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition-colors border border-zinc-700/30"
          >
            C
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-11 rounded-xl bg-zinc-800/80 hover:bg-zinc-700/80 active:bg-zinc-600 text-lg font-semibold text-zinc-100 transition-colors border border-zinc-700/40 shadow-sm"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Delete"
            className="h-11 rounded-xl bg-zinc-800/40 hover:bg-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-200 transition-colors border border-zinc-700/30"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z" />
              <line x1="18" y1="9" x2="12" y2="15" />
              <line x1="12" y1="9" x2="18" y2="15" />
            </svg>
          </button>
        </div>

        {/* Submit / Unlock Button */}
        <button
          type="button"
          disabled={pin.length === 0 || isSubmitting}
          onClick={handleSubmit}
          className="w-full max-w-[240px] py-2.5 px-4 rounded-xl font-semibold text-sm transition-all duration-150 flex items-center justify-center gap-2 shadow-lg disabled:opacity-40 disabled:cursor-not-allowed bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white shadow-blue-600/30"
        >
          {isSubmitting ? (
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 9.9-1" />
            </svg>
          )}
          <span>Unlock Workstation</span>
        </button>
      </div>

      {/* Bottom Actions */}
      <div className="flex items-center gap-6 mb-4 text-xs font-medium text-zinc-400">
        {onSwitchUser && (
          <button
            type="button"
            onClick={onSwitchUser}
            className="hover:text-zinc-200 transition-colors flex items-center gap-1.5"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            <span>Switch User</span>
          </button>
        )}
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="hover:text-rose-400 transition-colors flex items-center gap-1.5"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Sign Out</span>
          </button>
        )}
      </div>
    </div>
  );
};
