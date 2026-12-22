import React, { useState, useMemo } from 'react';

export interface ProcessTelemetryItem {
  pid: string;
  appId: string;
  windowId: string;
  name: string;
  title: string;
  status: 'running' | 'suspended' | 'background';
  cpuPercent: number;
  memoryMb: number;
  uptimeSeconds: number;
  isSandboxed?: boolean;
}

export interface SystemPerformanceMetrics {
  cpuUtilization: number;
  memoryUsedMb: number;
  memoryTotalMb: number;
  networkInKbps: number;
  networkOutKbps: number;
  storageUsedGb: number;
  storageTotalGb: number;
}

export interface SystemMonitorViewProps {
  processes: ProcessTelemetryItem[];
  metrics?: SystemPerformanceMetrics;
  onTerminateProcess?: (pid: string) => void;
  onRefresh?: () => void;
  className?: string;
}

export const SystemMonitorView: React.FC<SystemMonitorViewProps> = ({
  processes = [],
  metrics = {
    cpuUtilization: 14,
    memoryUsedMb: 420,
    memoryTotalMb: 2048,
    networkInKbps: 45,
    networkOutKbps: 18,
    storageUsedGb: 12.4,
    storageTotalGb: 50.0,
  },
  onTerminateProcess,
  onRefresh,
  className = '',
}) => {
  const [activeTab, setActiveTab] = useState<'processes' | 'performance'>('processes');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPid, setSelectedPid] = useState<string | null>(null);

  const filteredProcesses = useMemo(() => {
    if (!searchTerm.trim()) return processes;
    const lower = searchTerm.toLowerCase();
    return processes.filter(
      (p) =>
        p.name.toLowerCase().includes(lower) ||
        p.title.toLowerCase().includes(lower) ||
        p.pid.toLowerCase().includes(lower) ||
        p.appId.toLowerCase().includes(lower)
    );
  }, [processes, searchTerm]);

  const totalMemory = useMemo(() => {
    return processes.reduce((acc, p) => acc + p.memoryMb, 0);
  }, [processes]);

  const averageCpu = useMemo(() => {
    if (processes.length === 0) return 0;
    const sum = processes.reduce((acc, p) => acc + p.cpuPercent, 0);
    return Math.round(sum * 10) / 10;
  }, [processes]);

  const formatUptime = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const remainingSecs = sec % 60;
    return `${mins}m ${remainingSecs}s`;
  };

  const memPercent = Math.min(
    100,
    Math.round((metrics.memoryUsedMb / Math.max(1, metrics.memoryTotalMb)) * 100)
  );

  return (
    <div
      className={`flex flex-col h-full bg-zinc-950 text-zinc-100 select-none font-sans overflow-hidden ${className}`}
      data-testid="system-monitor-view"
    >
      {/* Top Header / Tab Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-zinc-900 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('processes')}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
              activeTab === 'processes'
                ? 'bg-zinc-800 text-emerald-400 border border-zinc-700 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
            data-testid="tab-processes"
          >
            Processes ({processes.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('performance')}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
              activeTab === 'performance'
                ? 'bg-zinc-800 text-emerald-400 border border-zinc-700 shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
            data-testid="tab-performance"
          >
            Performance & Gauges
          </button>
        </div>

        <div className="flex items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="p-1.5 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded transition-colors text-xs flex items-center gap-1"
              title="Refresh Telemetry"
              data-testid="refresh-telemetry-btn"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>Refresh</span>
            </button>
          )}

          {activeTab === 'processes' && selectedPid && onTerminateProcess && (
            <button
              type="button"
              onClick={() => {
                onTerminateProcess(selectedPid);
                setSelectedPid(null);
              }}
              className="px-2.5 py-1 bg-red-600/80 hover:bg-red-600 text-white font-medium text-xs rounded transition-colors shadow-sm flex items-center gap-1"
              data-testid="end-task-btn"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
              <span>End Task</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Body Content */}
      <div className="flex-1 overflow-auto p-4">
        {activeTab === 'processes' ? (
          <div className="flex flex-col h-full gap-3">
            {/* Search Filter & Summary Bar */}
            <div className="flex items-center justify-between gap-3">
              <div className="relative flex-1 max-w-xs">
                <input
                  type="text"
                  placeholder="Filter processes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-emerald-500 transition-colors"
                  data-testid="process-search-input"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-2.5 top-2 text-zinc-400 hover:text-zinc-200 text-xs"
                  >
                    ×
                  </button>
                )}
              </div>

              <div className="flex items-center gap-4 text-xs text-zinc-400">
                <span>Avg CPU: <strong className="text-zinc-200">{averageCpu}%</strong></span>
                <span>Workstation RAM: <strong className="text-zinc-200">{totalMemory} MB</strong></span>
              </div>
            </div>

            {/* Process Table */}
            <div className="flex-1 border border-zinc-800 rounded-md overflow-auto bg-zinc-900/50">
              <table className="w-full text-left border-collapse text-xs" data-testid="process-table">
                <thead>
                  <tr className="bg-zinc-800/80 text-zinc-400 sticky top-0 border-b border-zinc-800">
                    <th className="py-2 px-3 font-medium">Process Name / Title</th>
                    <th className="py-2 px-2 font-medium w-16 text-center">PID</th>
                    <th className="py-2 px-2 font-medium w-20 text-center">Status</th>
                    <th className="py-2 px-3 font-medium w-20 text-right">CPU %</th>
                    <th className="py-2 px-3 font-medium w-24 text-right">Memory</th>
                    <th className="py-2 px-3 font-medium w-20 text-right">Uptime</th>
                    <th className="py-2 px-3 font-medium w-20 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {filteredProcesses.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-zinc-500">
                        No active processes matching filter
                      </td>
                    </tr>
                  ) : (
                    filteredProcesses.map((proc) => {
                      const isSelected = selectedPid === proc.pid;
                      return (
                        <tr
                          key={proc.pid}
                          onClick={() => setSelectedPid(proc.pid)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-emerald-950/40 border-l-2 border-emerald-500'
                              : 'hover:bg-zinc-800/50'
                          }`}
                          data-testid={`process-row-${proc.pid}`}
                        >
                          <td className="py-2 px-3">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-zinc-200">{proc.name}</span>
                              {proc.isSandboxed && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] bg-purple-950/80 text-purple-300 border border-purple-800">
                                  Sandbox
                                </span>
                              )}
                              <span className="text-zinc-500 truncate max-w-[200px]">({proc.title})</span>
                            </div>
                          </td>
                          <td className="py-2 px-2 text-center text-zinc-400 font-mono text-[11px]">{proc.pid}</td>
                          <td className="py-2 px-2 text-center">
                            <span
                              className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-medium ${
                                proc.status === 'running'
                                  ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800'
                                  : 'bg-zinc-800 text-zinc-400'
                              }`}
                            >
                              {proc.status}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-zinc-300">{proc.cpuPercent.toFixed(1)}%</td>
                          <td className="py-2 px-3 text-right font-mono text-zinc-300">{proc.memoryMb} MB</td>
                          <td className="py-2 px-3 text-right text-zinc-400">{formatUptime(proc.uptimeSeconds)}</td>
                          <td className="py-2 px-3 text-center">
                            {onTerminateProcess && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onTerminateProcess(proc.pid);
                                }}
                                className="px-1.5 py-0.5 text-[11px] text-red-400 hover:text-red-200 hover:bg-red-950/50 rounded transition-colors"
                                title="Kill Process"
                                data-testid={`kill-btn-${proc.pid}`}
                              >
                                Kill
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* Performance Gauges Tab */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" data-testid="performance-metrics-grid">
            {/* CPU Gauge Card */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">CPU Load</span>
                <span className="text-sm font-bold text-emerald-400 font-mono">{metrics.cpuUtilization}%</span>
              </div>
              <div className="w-full bg-zinc-800 rounded-full h-3 overflow-hidden mb-2">
                <div
                  className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, metrics.cpuUtilization))}%` }}
                />
              </div>
              <p className="text-[11px] text-zinc-500">
                Active processes: {processes.length} • Virtual cores: 8
              </p>
            </div>

            {/* Memory Gauge Card */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Memory Allocation</span>
                <span className="text-sm font-bold text-sky-400 font-mono">
                  {metrics.memoryUsedMb} MB / {metrics.memoryTotalMb} MB ({memPercent}%)
                </span>
              </div>
              <div className="w-full bg-zinc-800 rounded-full h-3 overflow-hidden mb-2">
                <div
                  className="bg-sky-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${memPercent}%` }}
                />
              </div>
              <p className="text-[11px] text-zinc-500">
                Zenora Virtual Window Footprint: {totalMemory} MB
              </p>
            </div>

            {/* Network Throughput Card */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Network I/O</span>
                <span className="text-xs font-mono text-zinc-300">
                  ↓ {metrics.networkInKbps} KB/s • ↑ {metrics.networkOutKbps} KB/s
                </span>
              </div>
              <div className="flex items-center gap-3 mt-1">
                <div className="flex-1 bg-zinc-800 rounded p-2 text-center">
                  <div className="text-[10px] text-zinc-500 uppercase">Download</div>
                  <div className="text-xs font-bold text-emerald-400 font-mono">{metrics.networkInKbps} KB/s</div>
                </div>
                <div className="flex-1 bg-zinc-800 rounded p-2 text-center">
                  <div className="text-[10px] text-zinc-500 uppercase">Upload</div>
                  <div className="text-xs font-bold text-blue-400 font-mono">{metrics.networkOutKbps} KB/s</div>
                </div>
              </div>
              <p className="text-[11px] text-zinc-500 mt-2">
                WebSocket connection: Active • Apollo GraphQL Sync
              </p>
            </div>

            {/* Storage / VFS Telemetry Card */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Cloud VFS Storage</span>
                <span className="text-sm font-bold text-purple-400 font-mono">
                  {metrics.storageUsedGb} GB / {metrics.storageTotalGb} GB
                </span>
              </div>
              <div className="w-full bg-zinc-800 rounded-full h-3 overflow-hidden mb-2">
                <div
                  className="bg-purple-500 h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((metrics.storageUsedGb / Math.max(1, metrics.storageTotalGb)) * 100)
                    )}%`,
                  }}
                />
              </div>
              <p className="text-[11px] text-zinc-500">
                Encrypted PostgreSQL Blob store with S3 offload
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
