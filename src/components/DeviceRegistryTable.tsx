import { useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { formatCategoryLabel } from '../lib/validation';
import type { Device, DeviceIssue, StatusFilter } from '../types';
import {
  InternetStatusBarToggle,
  PowerStatusBarToggle,
} from './AnimatedStatusBars';
import { DeviceCategoryIcon } from './DeviceIcon';

interface DeviceRegistryTableProps {
  devices: Device[];
  issues: DeviceIssue[];
  loading: boolean;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  departmentFilter: string;
  onDepartmentFilterChange: (value: string) => void;
  departmentOptions: string[];
  statusFilter: StatusFilter;
  onStatusFilterChange: (filter: StatusFilter) => void;
  onSelectDevice: (device: Device) => void;
  onTogglePower: (device: Device) => Promise<void>;
  onToggleInternet: (device: Device) => Promise<void>;
  onEditDevice: (device: Device) => void;
  onDeleteDevice: (device: Device) => Promise<void>;
  onOpenLogIssue: (deviceId: string) => void;
  onOpenAddDevice: () => void;
  onSeedSampleData: () => Promise<void>;
  seeding: boolean;
  totalOwnedDevices: number;
}

export function DeviceRegistryTable({
  devices,
  issues,
  loading,
  searchQuery,
  onSearchChange,
  departmentFilter,
  onDepartmentFilterChange,
  departmentOptions,
  statusFilter,
  onStatusFilterChange,
  onSelectDevice,
  onTogglePower,
  onToggleInternet,
  onEditDevice,
  onDeleteDevice,
  onOpenLogIssue,
  onOpenAddDevice,
  onSeedSampleData,
  seeding,
  totalOwnedDevices,
}: DeviceRegistryTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openIssueCountByDevice = new Map<string, number>();
  for (const issue of issues) {
    if (issue.status !== 'resolved') {
      openIssueCountByDevice.set(
        issue.deviceId,
        (openIssueCountByDevice.get(issue.deviceId) || 0) + 1
      );
    }
  }

  async function handleCopy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 1400);
    } catch {
      // Clipboard blocked
    }
  }

  function handleExportCsv() {
    const headers = [
      'Device Name',
      'Category',
      'Department',
      'Location',
      'IP Address',
      'MAC Address',
      'Power Status',
      'Internet Connection',
      'Open Issues',
      'Notes',
    ];
    const rows = devices.map((d) => [
      d.name,
      formatCategoryLabel(d.category),
      d.department || 'Unassigned',
      d.location,
      d.ipAddress,
      d.macAddress,
      d.powerStatus.toUpperCase(),
      d.internetStatus === 'connected' ? 'Connected' : 'Not Connected',
      String(openIssueCountByDevice.get(d.id) || 0),
      d.notes,
    ]);
    const csvContent = [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'campus-it-devices.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const filterButtons: { id: StatusFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'on', label: 'Power ON' },
    { id: 'off', label: 'Power OFF' },
    { id: 'disconnected', label: 'No Internet' },
    { id: 'has_issues', label: 'Has Issues' },
  ];

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search hostname, IP, MAC, department, or room..."
              aria-label="Search devices by hostname, IP, MAC, department, or location"
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            value={departmentFilter}
            onChange={(e) => onDepartmentFilterChange(e.target.value)}
            aria-label="Filter by department"
            className="px-3 py-2 text-xs font-medium bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">All Departments</option>
            <option value="unassigned">Unassigned</option>
            {departmentOptions.map((deptName) => (
              <option key={deptName} value={deptName}>
                {deptName}
              </option>
            ))}
          </select>

          <div
            className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto"
            role="group"
            aria-label="Filter devices by operational status"
          >
            {filterButtons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => onStatusFilterChange(btn.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === btn.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {devices.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          )}
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading ? (
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {[1, 2, 3, 4, 5].map((row) => (
            <div
              key={row}
              className="px-5 py-4 flex items-center justify-between gap-4 animate-pulse"
            >
              <div className="flex items-center gap-3 w-1/3">
                <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-800" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-3.5 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-3 w-24 bg-slate-100 dark:bg-slate-800/70 rounded" />
                </div>
              </div>
              <div className="h-3.5 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-3.5 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-3.5 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
            </div>
          ))}
        </div>
      ) : devices.length === 0 ? (
        <div className="px-6 py-14 text-center max-w-md mx-auto space-y-4">
          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {totalOwnedDevices === 0
                ? 'No college IT devices registered yet'
                : 'No devices match your current filter'}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {totalOwnedDevices === 0
                ? 'Add your PCs, printers, CCTV cameras, routers, and switches with their IP and MAC addresses to monitor live status and issues.'
                : 'Try clearing your search query or switching the status filter above.'}
            </p>
          </div>
          {totalOwnedDevices === 0 && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenAddDevice}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Add First Device
              </button>
              <button
                type="button"
                onClick={() => void onSeedSampleData()}
                disabled={seeding}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                {seeding ? 'Loading Sample Fleet...' : 'Load 8 Sample Campus Devices'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 pl-5 pr-3">Device & Location</th>
                <th className="py-3 px-3">IP & MAC Address</th>
                <th className="py-3 px-3">Power Status</th>
                <th className="py-3 px-3">Internet Connection</th>
                <th className="py-3 px-3">Issues</th>
                <th className="py-3 pl-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {devices.map((device) => {
                const openCount = openIssueCountByDevice.get(device.id) || 0;
                const isConfirmingDelete = confirmDeleteId === device.id;

                return (
                  <tr
                    key={device.id}
                    onClick={() => onSelectDevice(device)}
                    className="group cursor-pointer hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    {/* Device & Location */}
                    <td className="py-3.5 pl-5 pr-3 align-middle">
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0">
                          <DeviceCategoryIcon category={device.category} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                            {device.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {formatCategoryLabel(device.category)}
                            {device.department ? ` · ${device.department}` : ''}
                            {` · ${device.location}`}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* IP & MAC Address */}
                    <td className="py-3.5 px-3 align-middle">
                      <div className="space-y-0.5 font-mono tabular-nums min-w-[165px]">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleCopy(`ip-${device.id}`, device.ipAddress);
                          }}
                          title="Copy IP address"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        >
                          {device.ipAddress}
                          {copiedId === `ip-${device.id}` ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                          )}
                        </button>
                        <div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleCopy(
                                `mac-${device.id}`,
                                device.macAddress
                              );
                            }}
                            title="Copy MAC address"
                            className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                          >
                            {device.macAddress}
                            {copiedId === `mac-${device.id}` && (
                              <Check className="w-3 h-3 text-emerald-600" />
                            )}
                          </button>
                        </div>
                      </div>
                    </td>

                    {/* Animated Power Bar */}
                    <td className="py-3.5 px-3 align-middle">
                      <PowerStatusBarToggle
                        status={device.powerStatus}
                        onToggle={() => void onTogglePower(device)}
                      />
                    </td>

                    {/* Animated Internet Connection Bar */}
                    <td className="py-3.5 px-3 align-middle">
                      <InternetStatusBarToggle
                        status={device.internetStatus}
                        onToggle={() => void onToggleInternet(device)}
                      />
                    </td>

                    {/* Unboxed Issues Summary */}
                    <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                      {openCount > 0 ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectDevice(device);
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:underline"
                        >
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span className="font-mono tabular-nums">
                            {openCount}
                          </span>{' '}
                          {openCount === 1 ? 'Open Issue' : 'Open Issues'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenLogIssue(device.id);
                          }}
                          className="text-xs text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        >
                          Healthy · Log issue
                        </button>
                      )}
                    </td>

                    {/* Actions */}
                    <td
                      className="py-3.5 pl-3 pr-5 align-middle text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isConfirmingDelete ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              void onDeleteDevice(device);
                            }}
                            className="px-2.5 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-md transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenLogIssue(device.id)}
                            title="Log issue for device"
                            className="p-2 rounded-lg text-slate-500 hover:text-amber-600 dark:text-slate-400 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <AlertCircle className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditDevice(device)}
                            title="Edit device"
                            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(device.id)}
                            title="Remove device"
                            className="p-2 rounded-lg text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
