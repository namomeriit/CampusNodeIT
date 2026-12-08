import { Power, Wifi, WifiOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';
import type { Device, DeviceIssue, InternetStatus, PowerStatus } from '../types';

interface FleetStatusOverviewProps {
  devices: Device[];
  issues: DeviceIssue[];
}

export function FleetStatusOverview({ devices, issues }: FleetStatusOverviewProps) {
  const total = devices.length;
  const poweredOn = devices.filter((d) => d.powerStatus === 'on').length;
  const poweredOff = total - poweredOn;
  const connected = devices.filter((d) => d.internetStatus === 'connected').length;
  const disconnected = total - connected;

  const openIssues = issues.filter((i) => i.status === 'open').length;
  const inProgressIssues = issues.filter((i) => i.status === 'in_progress').length;
  const resolvedIssues = issues.filter((i) => i.status === 'resolved').length;
  const activeIssuesCount = openIssues + inProgressIssues;

  const devicesWithIssues = new Set(
    issues.filter((i) => i.status !== 'resolved').map((i) => i.deviceId)
  ).size;
  const healthyDevices = Math.max(0, total - devicesWithIssues);

  const powerPct = total > 0 ? Math.round((poweredOn / total) * 100) : 0;
  const internetPct = total > 0 ? Math.round((connected / total) * 100) : 0;
  const healthyPct = total > 0 ? Math.round((healthyDevices / total) * 100) : 100;

  return (
    <section
      aria-label="Live device status overview"
      className="grid grid-cols-1 md:grid-cols-3 gap-4"
    >
      {/* Power ON / OFF Animated Tracking Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Power Status (ON / OFF)
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {poweredOn}
              </span>
              <span className="text-sm font-mono tabular-nums text-slate-500 dark:text-slate-400">
                / {total} ON
              </span>
            </div>
          </div>
          <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
            <Power className="w-4 h-4" />
          </div>
        </div>

        <div className="space-y-2">
          <div
            className="relative h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
            role="progressbar"
            aria-valuenow={powerPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Power ON percentage: ${powerPct}%`}
          >
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: powerPct / 100 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: 'left center' }}
              className="relative h-full w-full bg-emerald-600 dark:bg-emerald-500 rounded-full overflow-hidden"
            >
              {poweredOn > 0 && (
                <div className="animate-status-flow absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
              )}
            </motion.div>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
            <span>{poweredOn} Powered ON</span>
            <span aria-hidden="true">·</span>
            <span>{poweredOff} Powered OFF</span>
          </div>
        </div>
      </div>

      {/* Internet Connectivity Animated Tracking Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Internet Connection
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {connected}
              </span>
              <span className="text-sm font-mono tabular-nums text-slate-500 dark:text-slate-400">
                / {total} Connected
              </span>
            </div>
          </div>
          <div
            className={`p-2 rounded-lg ${
              disconnected > 0
                ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400'
                : 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400'
            }`}
          >
            {connected > 0 || total === 0 ? (
              <Wifi className="w-4 h-4" />
            ) : (
              <WifiOff className="w-4 h-4" />
            )}
          </div>
        </div>

        <div className="space-y-2">
          <div
            className="relative h-2.5 w-full rounded-full bg-red-100 dark:bg-red-950/50 overflow-hidden"
            role="progressbar"
            aria-valuenow={internetPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Internet connected percentage: ${internetPct}%`}
          >
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: internetPct / 100 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: 'left center' }}
              className="relative h-full w-full bg-blue-600 dark:bg-blue-500 rounded-full overflow-hidden"
            >
              {connected > 0 && (
                <div className="animate-status-flow absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent" />
              )}
            </motion.div>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
            <span>{connected} Connected</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                disconnected > 0
                  ? 'text-red-600 dark:text-red-400 font-medium'
                  : undefined
              }
            >
              {disconnected} Not Connected
            </span>
          </div>
        </div>
      </div>

      {/* Active Issues Tracking Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Hardware & Network Issues
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span
                className={`text-2xl font-bold font-mono tabular-nums ${
                  activeIssuesCount > 0
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {activeIssuesCount}
              </span>
              <span className="text-sm font-mono tabular-nums text-slate-500 dark:text-slate-400">
                Active · {resolvedIssues} Resolved
              </span>
            </div>
          </div>
          <div
            className={`p-2 rounded-lg ${
              activeIssuesCount > 0
                ? 'bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400'
                : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {activeIssuesCount > 0 ? (
              <AlertCircle className="w-4 h-4" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
          </div>
        </div>

        <div className="space-y-2">
          <div
            className="relative h-2.5 w-full rounded-full bg-amber-200 dark:bg-amber-950/60 overflow-hidden"
            role="progressbar"
            aria-valuenow={healthyPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Devices without open issues: ${healthyPct}%`}
          >
            <motion.div
              initial={{ scaleX: 1 }}
              animate={{ scaleX: healthyPct / 100 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: 'left center' }}
              className="relative h-full w-full bg-emerald-600 dark:bg-emerald-500 rounded-full overflow-hidden"
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
            <span>{openIssues} Open</span>
            <span aria-hidden="true">·</span>
            <span>{inProgressIssues} In Progress</span>
            <span aria-hidden="true">·</span>
            <span>{devicesWithIssues} Affected</span>
          </div>
        </div>
      </div>
    </section>
  );
}

interface PowerStatusBarToggleProps {
  status: PowerStatus;
  onToggle: () => void;
  disabled?: boolean;
}

export function PowerStatusBarToggle({
  status,
  onToggle,
  disabled,
}: PowerStatusBarToggleProps) {
  const isOn = status === 'on';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      disabled={disabled}
      title={isOn ? 'Click to mark device Powered OFF' : 'Click to mark device Powered ON'}
      className="group flex items-center gap-2.5 py-1.5 px-2 -mx-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0"
    >
      <div
        className={`relative w-16 h-2 rounded-full overflow-hidden transition-colors ${
          isOn
            ? 'bg-emerald-600 dark:bg-emerald-500'
            : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        {isOn && (
          <div className="animate-status-flow absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/60 to-transparent" />
        )}
      </div>
      <span
        className={`text-xs font-mono font-semibold tabular-nums w-7 text-left ${
          isOn
            ? 'text-emerald-700 dark:text-emerald-400'
            : 'text-slate-500 dark:text-slate-400'
        }`}
      >
        {isOn ? 'ON' : 'OFF'}
      </span>
    </button>
  );
}

interface InternetStatusBarToggleProps {
  status: InternetStatus;
  onToggle: () => void;
  disabled?: boolean;
}

export function InternetStatusBarToggle({
  status,
  onToggle,
  disabled,
}: InternetStatusBarToggleProps) {
  const isConnected = status === 'connected';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      disabled={disabled}
      title={
        isConnected
          ? 'Click to mark Internet Not Connected'
          : 'Click to mark Internet Connected'
      }
      className="group flex items-center gap-2.5 py-1.5 px-2 -mx-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0"
    >
      {isConnected ? (
        <div className="flex items-end gap-0.5 h-3.5 w-5" aria-hidden="true">
          <span className="animate-signal-bar-1 w-1 h-1.5 rounded-xs bg-blue-600 dark:bg-blue-400" />
          <span className="animate-signal-bar-2 w-1 h-2 rounded-xs bg-blue-600 dark:bg-blue-400" />
          <span className="animate-signal-bar-3 w-1 h-2.5 rounded-xs bg-blue-600 dark:bg-blue-400" />
          <span className="animate-signal-bar-4 w-1 h-3.5 rounded-xs bg-blue-600 dark:bg-blue-400" />
        </div>
      ) : (
        <WifiOff className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
      )}
      <span
        className={`text-xs font-medium ${
          isConnected
            ? 'text-blue-700 dark:text-blue-400'
            : 'text-red-600 dark:text-red-400'
        }`}
      >
        {isConnected ? 'Connected' : 'Not Connected'}
      </span>
    </button>
  );
}
