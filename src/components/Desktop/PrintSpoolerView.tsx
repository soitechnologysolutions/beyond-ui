import React, { useState, useMemo } from 'react';
import { PrintJobItem, PrinterDevice, PrintSpoolerViewProps, PrintJobFormat } from './types';

export const PrintSpoolerView: React.FC<PrintSpoolerViewProps> = ({
  printers = [],
  jobs = [],
  defaultPrinter,
  onRetryJob,
  onCancelJob,
  onReprintJob,
  onDeleteJob,
  onClearCompleted,
  onTestPrint,
  onOpenCashDrawer,
  onRefreshPrinters,
  className = '',
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'completed' | 'failed'>('all');
  const [selectedPrinterName, setSelectedPrinterName] = useState<string>(
    defaultPrinter || printers.find((p) => p.isDefault)?.name || (printers[0]?.name || '')
  );
  const [selectedFormat, setSelectedFormat] = useState<PrintJobFormat>('80mm');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      // Filter status
      if (filter === 'active') {
        if (job.status !== 'spooling' && job.status !== 'printing') return false;
      } else if (filter === 'completed') {
        if (job.status !== 'completed') return false;
      } else if (filter === 'failed') {
        if (job.status !== 'failed' && job.status !== 'cancelled') return false;
      }

      // Search term
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchesTitle = job.documentTitle.toLowerCase().includes(query);
        const matchesPrinter = job.printerName.toLowerCase().includes(query);
        const matchesId = job.id.toLowerCase().includes(query);
        if (!matchesTitle && !matchesPrinter && !matchesId) return false;
      }

      return true;
    });
  }, [jobs, filter, searchTerm]);

  const activeCount = useMemo(
    () => jobs.filter((j) => j.status === 'spooling' || j.status === 'printing').length,
    [jobs]
  );
  const failedCount = useMemo(
    () => jobs.filter((j) => j.status === 'failed' || j.status === 'cancelled').length,
    [jobs]
  );

  const getStatusBadge = (status: PrintJobItem['status']) => {
    switch (status) {
      case 'spooling':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-amber-500/10 text-amber-500 border border-amber-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            Spooling
          </span>
        );
      case 'printing':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-blue-500/10 text-blue-500 border border-blue-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-spin" />
            Printing
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            Completed
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-rose-500/10 text-rose-500 border border-rose-500/20">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            Failed
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-zinc-500/10 text-zinc-400 border border-zinc-500/20">
            Cancelled
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className={`flex flex-col h-full bg-surface text-foreground select-none overflow-hidden ${className}`}>
      {/* Top Header / Hardware Bar */}
      <div className="p-4 border-b border-border/50 bg-surface-muted/30 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
              />
            </svg>
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-wide flex items-center gap-2">
              Print Spooler & Hardware Terminal
              {activeCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-blue-500 text-white animate-pulse">
                  {activeCount} active
                </span>
              )}
            </h2>
            <p className="text-xs text-muted-foreground">
              Thermal receipt printers, kitchen display queues & cash drawer triggers
            </p>
          </div>
        </div>

        {/* Diagnostic Actions */}
        <div className="flex items-center gap-2">
          {onRefreshPrinters && (
            <button
              type="button"
              onClick={onRefreshPrinters}
              className="p-1.5 rounded-lg border border-border hover:bg-surface-muted text-muted-foreground hover:text-foreground text-xs font-medium transition-colors"
              title="Refresh Printers"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            </button>
          )}

          {onOpenCashDrawer && (
            <button
              type="button"
              onClick={() => onOpenCashDrawer(selectedPrinterName)}
              className="px-2.5 py-1.5 rounded-lg border border-border hover:bg-surface-muted text-foreground text-xs font-medium flex items-center gap-1.5 transition-colors"
              title="Kick POS Cash Drawer (ESC/POS Pulse)"
            >
              <svg className="w-3.5 h-3.5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Kick Drawer
            </button>
          )}

          {onTestPrint && (
            <button
              type="button"
              onClick={() => onTestPrint(selectedPrinterName, selectedFormat)}
              className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium flex items-center gap-1.5 hover:bg-primary/90 transition-colors shadow-sm"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              Test Print
            </button>
          )}
        </div>
      </div>

      {/* Printer Selection Cards */}
      <div className="p-3 border-b border-border/40 bg-surface-muted/10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
        {printers.map((printer) => {
          const isSelected = printer.name === selectedPrinterName;
          return (
            <div
              key={printer.name}
              onClick={() => setSelectedPrinterName(printer.name)}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                isSelected
                  ? 'border-primary/50 bg-primary/5 shadow-sm'
                  : 'border-border/60 hover:border-border bg-surface'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold truncate text-foreground">{printer.displayName || printer.name}</span>
                  {printer.isDefault && (
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-primary/20 text-primary">
                      Default
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5 text-[11px] text-muted-foreground">
                  <span className="capitalize">{printer.type.replace('-', ' ')}</span>
                  <span>•</span>
                  <span>{printer.paperWidth}</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`w-2 h-2 rounded-full ${
                    printer.status === 'online'
                      ? 'bg-emerald-500 ring-2 ring-emerald-500/20'
                      : printer.status === 'idle'
                      ? 'bg-amber-500 ring-2 ring-amber-500/20'
                      : 'bg-zinc-400'
                  }`}
                  title={`Status: ${printer.status}`}
                />
              </div>
            </div>
          );
        })}

        {printers.length === 0 && (
          <div className="col-span-full py-2 text-center text-xs text-muted-foreground">
            No hardware printers detected. Connect a thermal printer or launch Zenora Desktop Electron runtime.
          </div>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3 border-b border-border/40 flex flex-wrap items-center justify-between gap-3 bg-surface">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
              filter === 'all' ? 'bg-primary text-primary-foreground' : 'hover:bg-surface-muted text-muted-foreground'
            }`}
          >
            All Jobs ({jobs.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('active')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
              filter === 'active' ? 'bg-primary text-primary-foreground' : 'hover:bg-surface-muted text-muted-foreground'
            }`}
          >
            Active
            {activeCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-blue-500 text-white text-[10px]">
                {activeCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setFilter('completed')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
              filter === 'completed' ? 'bg-primary text-primary-foreground' : 'hover:bg-surface-muted text-muted-foreground'
            }`}
          >
            Completed
          </button>
          <button
            type="button"
            onClick={() => setFilter('failed')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
              filter === 'failed' ? 'bg-primary text-primary-foreground' : 'hover:bg-surface-muted text-muted-foreground'
            }`}
          >
            Failed
            {failedCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px]">
                {failedCount}
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search spooler..."
              className="w-44 sm:w-56 pl-7 pr-2 py-1 text-xs rounded-lg border border-border bg-surface-muted/40 focus:outline-none focus:ring-1 focus:ring-primary text-foreground placeholder:text-muted-foreground"
            />
            <svg
              className="w-3.5 h-3.5 absolute left-2 top-2 text-muted-foreground"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          {onClearCompleted && (
            <button
              type="button"
              onClick={onClearCompleted}
              className="px-2 py-1 rounded-lg border border-border hover:bg-surface-muted text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              Clear Completed
            </button>
          )}
        </div>
      </div>

      {/* Spooler Job Queue Table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-border/50 bg-surface-muted/20 text-muted-foreground text-[11px] uppercase tracking-wider font-semibold sticky top-0 backdrop-blur-sm z-10">
              <th className="py-2.5 px-3">Job ID</th>
              <th className="py-2.5 px-3">Document / Order</th>
              <th className="py-2.5 px-3">Target Printer</th>
              <th className="py-2.5 px-3">Format</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Time</th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/30">
            {filteredJobs.map((job) => (
              <tr key={job.id} className="hover:bg-surface-muted/30 transition-colors group">
                <td className="py-2.5 px-3 font-mono text-[11px] text-muted-foreground">{job.id.slice(0, 8)}</td>
                <td className="py-2.5 px-3 font-medium text-foreground">{job.documentTitle}</td>
                <td className="py-2.5 px-3 text-muted-foreground">{job.printerName}</td>
                <td className="py-2.5 px-3 text-muted-foreground uppercase font-mono text-[10px]">{job.format}</td>
                <td className="py-2.5 px-3">{getStatusBadge(job.status)}</td>
                <td className="py-2.5 px-3 text-muted-foreground text-[11px]">
                  {new Date(job.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </td>
                <td className="py-2.5 px-3 text-right space-x-1.5 whitespace-nowrap">
                  {job.status === 'failed' && onRetryJob && (
                    <button
                      type="button"
                      onClick={() => onRetryJob(job.id)}
                      className="px-2 py-0.5 rounded text-[11px] font-medium bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 border border-amber-500/20 transition-colors"
                    >
                      Retry
                    </button>
                  )}
                  {(job.status === 'spooling' || job.status === 'printing') && onCancelJob && (
                    <button
                      type="button"
                      onClick={() => onCancelJob(job.id)}
                      className="px-2 py-0.5 rounded text-[11px] font-medium bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 border border-rose-500/20 transition-colors"
                    >
                      Cancel
                    </button>
                  )}
                  {job.status === 'completed' && onReprintJob && (
                    <button
                      type="button"
                      onClick={() => onReprintJob(job.id)}
                      className="px-2 py-0.5 rounded text-[11px] font-medium bg-surface-muted hover:bg-surface-muted/80 border border-border text-foreground transition-colors"
                    >
                      Reprint
                    </button>
                  )}
                  {onDeleteJob && (
                    <button
                      type="button"
                      onClick={() => onDeleteJob(job.id)}
                      className="p-1 rounded text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                      title="Remove from queue"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  )}
                </td>
              </tr>
            ))}

            {filteredJobs.length === 0 && (
              <tr>
                <td colSpan={7} className="py-12 text-center text-muted-foreground">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <svg className="w-8 h-8 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                    </svg>
                    <p className="text-xs font-medium">No print jobs in this queue</p>
                    <p className="text-[11px] opacity-70">
                      Receipts printed from POS or chits from orders will appear here in real time.
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
