import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  formatIssueStatusLabel,
  formatSeverityLabel,
} from '../lib/validation';
import type { Device, DeviceIssue, IssueStatus } from '../types';

interface IssuesViewProps {
  issues: DeviceIssue[];
  devices: Device[];
  loading: boolean;
  onOpenLogIssue: (deviceId?: string) => void;
  onUpdateStatus: (issue: DeviceIssue, nextStatus: IssueStatus) => Promise<void>;
  onDeleteIssue: (issueId: string) => Promise<void>;
  onSelectDeviceById: (deviceId: string) => void;
}

export function IssuesView({
  issues,
  devices,
  loading,
  onOpenLogIssue,
  onUpdateStatus,
  onDeleteIssue,
  onSelectDeviceById,
}: IssuesViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | IssueStatus>('all');
  const [search, setSearch] = useState('');

  const deviceById = new Map(devices.map((d) => [d.id, d]));

  const filteredIssues = issues.filter((issue) => {
    if (statusFilter !== 'all' && issue.status !== statusFilter) {
      return false;
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const dev = deviceById.get(issue.deviceId);
      const hay = [
        issue.title,
        issue.description,
        issue.deviceName,
        issue.reportedBy,
        dev?.ipAddress || '',
        dev?.location || '',
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const tabs: { id: 'all' | IssueStatus; label: string }[] = [
    { id: 'all', label: 'All Issues' },
    { id: 'open', label: 'Open' },
    { id: 'in_progress', label: 'In Progress' },
    { id: 'resolved', label: 'Resolved' },
  ];

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search issues, device names, or IP..."
              aria-label="Search device issues"
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenLogIssue()}
          disabled={devices.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Log New Issue
        </button>
      </div>

      {loading ? (
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {[1, 2, 3].map((row) => (
            <div key={row} className="p-5 animate-pulse space-y-2">
              <div className="h-4 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-3 w-72 bg-slate-100 dark:bg-slate-800/70 rounded" />
            </div>
          ))}
        </div>
      ) : filteredIssues.length === 0 ? (
        <div className="px-6 py-14 text-center max-w-md mx-auto space-y-3">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {issues.length === 0
                ? 'No hardware or network issues logged'
                : 'No issues match this filter'}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {devices.length === 0
                ? 'Register a device first before logging diagnostic tickets.'
                : 'Track faulty Ethernet ports, offline CCTV streams, or printer jams here.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {filteredIssues.map((issue) => {
            const dev = deviceById.get(issue.deviceId);
            const isResolved = issue.status === 'resolved';
            const updatedLabel = issue.updatedAt
              ? issue.updatedAt.toDate().toLocaleString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'Just now';

            return (
              <div
                key={issue.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        issue.severity === 'critical' ||
                        issue.severity === 'high'
                          ? 'text-red-600 dark:text-red-400'
                          : issue.severity === 'medium'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <AlertCircle className="w-3.5 h-3.5" />
                      {formatSeverityLabel(issue.severity)} Severity
                    </span>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectDeviceById(issue.deviceId)}
                      className="font-mono text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      {issue.deviceName}
                      {dev ? ` (${dev.ipAddress})` : ''}
                    </button>
                    {dev && (
                      <>
                        <span aria-hidden="true" className="text-slate-400">
                          ·
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {dev.location}
                        </span>
                      </>
                    )}
                  </div>

                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {issue.title}
                  </h4>

                  {issue.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-3xl">
                      {issue.description}
                    </p>
                  )}

                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-0.5 font-mono tabular-nums">
                    <span>Reported by {issue.reportedBy}</span>
                    <span aria-hidden="true">·</span>
                    <span>Updated {updatedLabel}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {isResolved ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 px-2">
                      <CheckCircle2 className="w-4 h-4" />
                      Resolved
                    </span>
                  ) : (
                    <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                      <button
                        type="button"
                        onClick={() => void onUpdateStatus(issue, 'open')}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          issue.status === 'open'
                            ? 'bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void onUpdateStatus(issue, 'in_progress')
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          issue.status === 'in_progress'
                            ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        <Clock className="w-3 h-3" />
                        In Progress
                      </button>
                      <button
                        type="button"
                        onClick={() => void onUpdateStatus(issue, 'resolved')}
                        className="px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-white dark:hover:bg-slate-900 rounded-md transition-colors whitespace-nowrap"
                      >
                        Resolve
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => void onDeleteIssue(issue.id)}
                    title={`Delete ${formatIssueStatusLabel(issue.status).toLowerCase()} issue`}
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
