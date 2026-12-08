import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatCategoryLabel,
  formatIssueStatusLabel,
  formatSeverityLabel,
} from '../lib/validation';
import type { Device, DeviceIssue, IssueStatus } from '../types';
import {
  InternetStatusBarToggle,
  PowerStatusBarToggle,
} from './AnimatedStatusBars';
import { DeviceCategoryIcon } from './DeviceIcon';

interface DeviceDetailDrawerProps {
  device: Device | null;
  issues: DeviceIssue[];
  onClose: () => void;
  onEditDevice: (device: Device) => void;
  onDeleteDevice: (device: Device) => Promise<void>;
  onTogglePower: (device: Device) => Promise<void>;
  onToggleInternet: (device: Device) => Promise<void>;
  onOpenLogIssue: (deviceId: string) => void;
  onUpdateIssueStatus: (issue: DeviceIssue, nextStatus: IssueStatus) => Promise<void>;
  onDeleteIssue: (issueId: string) => Promise<void>;
}

export function DeviceDetailDrawer({
  device,
  issues,
  onClose,
  onEditDevice,
  onDeleteDevice,
  onTogglePower,
  onToggleInternet,
  onOpenLogIssue,
  onUpdateIssueStatus,
  onDeleteIssue,
}: DeviceDetailDrawerProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  if (!device) return null;

  const deviceIssues = issues.filter((i) => i.deviceId === device.id);

  async function copyText(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 1500);
    } catch {
      // Clipboard blocked
    }
  }

  async function handleConfirmDelete() {
    if (!device) return;
    setBusyAction(true);
    try {
      await onDeleteDevice(device);
      setConfirmDelete(false);
      onClose();
    } finally {
      setBusyAction(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-slate-950/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-device-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full overflow-y-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-start gap-3 min-w-0">
            <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0">
              <DeviceCategoryIcon category={device.category} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="drawer-device-title"
                className="text-lg font-semibold text-slate-900 dark:text-slate-100 truncate"
              >
                {device.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {formatCategoryLabel(device.category)}
                {device.department ? ` · ${device.department}` : ''}
                {` · ${device.location}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close device details"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1">
          {/* Live Status Controls */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Live Operational State (Click to toggle)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-1.5">
                <span className="text-xs text-slate-500 dark:text-slate-400 block">
                  Power State
                </span>
                <PowerStatusBarToggle
                  status={device.powerStatus}
                  onToggle={() => void onTogglePower(device)}
                />
              </div>

              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-1.5">
                <span className="text-xs text-slate-500 dark:text-slate-400 block">
                  Internet Connection
                </span>
                <InternetStatusBarToggle
                  status={device.internetStatus}
                  onToggle={() => void onToggleInternet(device)}
                />
              </div>
            </div>
          </div>

          {/* Network Identity */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Network Addressing
            </h3>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  IPv4 Address
                </span>
                <button
                  type="button"
                  onClick={() => void copyText('ip', device.ipAddress)}
                  className="inline-flex items-center gap-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {device.ipAddress}
                  {copiedField === 'ip' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </button>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  MAC Address
                </span>
                <button
                  type="button"
                  onClick={() => void copyText('mac', device.macAddress)}
                  className="inline-flex items-center gap-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {device.macAddress}
                  {copiedField === 'mac' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Hardware / Rack Notes */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Hardware & Port Notes
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 bg-slate-50/50 dark:bg-slate-950/40">
              {device.notes || 'No hardware or switch port notes recorded.'}
            </p>
          </div>

          {/* Device Issues */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Tracked Issues ({deviceIssues.length})
              </h3>
              <button
                type="button"
                onClick={() => onOpenLogIssue(device.id)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Log Issue
              </button>
            </div>

            {deviceIssues.length === 0 ? (
              <div className="flex items-center gap-2.5 p-4 rounded-lg border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>No issues logged for this device.</span>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                {deviceIssues.map((issue) => {
                  const isResolved = issue.status === 'resolved';
                  return (
                    <div key={issue.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 text-xs">
                            <span
                              className={`font-semibold ${
                                issue.severity === 'critical' ||
                                issue.severity === 'high'
                                  ? 'text-red-600 dark:text-red-400'
                                  : issue.severity === 'medium'
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {formatSeverityLabel(issue.severity)}
                            </span>
                            <span aria-hidden="true" className="text-slate-400">
                              ·
                            </span>
                            <span
                              className={
                                isResolved
                                  ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                  : 'text-slate-600 dark:text-slate-300 font-medium'
                              }
                            >
                              {formatIssueStatusLabel(issue.status)}
                            </span>
                          </div>
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                            {issue.title}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => void onDeleteIssue(issue.id)}
                          title="Delete issue log"
                          className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {issue.description && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {issue.description}
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Reported by {issue.reportedBy}
                        </span>

                        {!isResolved ? (
                          <div className="flex items-center gap-2">
                            {issue.status === 'open' && (
                              <button
                                type="button"
                                onClick={() =>
                                  void onUpdateIssueStatus(issue, 'in_progress')
                                }
                                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                              >
                                Start Work
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                void onUpdateIssueStatus(issue, 'resolved')
                              }
                              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
                            >
                              Mark Resolved
                            </button>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Closed
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-3">
          {!confirmDelete ? (
            <>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove Device
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditDevice(device);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Device
              </button>
            </>
          ) : (
            <div className="flex items-center justify-between w-full gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                <AlertCircle className="w-4 h-4 shrink-0" />
                Remove {device.name}?
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  disabled={busyAction}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleConfirmDelete()}
                  disabled={busyAction}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
                >
                  {busyAction ? 'Removing...' : 'Confirm Remove'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
