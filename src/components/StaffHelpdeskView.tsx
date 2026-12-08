import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BotMessageSquare,
  Camera,
  CheckCircle2,
  Monitor,
  Network,
  Printer,
  Send,
  Stethoscope,
} from 'lucide-react';
import { ISSUE_LIMITS, validateIssueInput } from '../lib/validation';
import type {
  Department,
  Device,
  IssueFormValues,
  IssueSeverity,
} from '../types';

interface StaffHelpdeskViewProps {
  departments: Department[];
  devices: Device[];
  defaultReporter: string;
  onSubmitIssue: (values: IssueFormValues) => Promise<void>;
  onAskAiWithPrompt: (prompt: string) => void;
  onOpenAddDevice: () => void;
}

const COMMON_ISSUE_TEMPLATES: {
  label: string;
  title: string;
  severity: IssueSeverity;
  description: string;
  icon: typeof Monitor;
}[] = [
  {
    label: 'PC Not Booting / Screen Blank',
    title: 'Workstation fails to power on or no display output',
    severity: 'high',
    description:
      'Power cable and wall switch checked. System unit does not boot to login screen.',
    icon: Monitor,
  },
  {
    label: 'No Internet / Hospital LAN',
    title: 'No LAN or Wi-Fi internet connectivity at workstation',
    severity: 'high',
    description:
      'Browser and HIS/LIS portal unreachable. Network icon shows disconnected or no internet.',
    icon: Network,
  },
  {
    label: 'Printer Jam / Offline',
    title: 'Department printer offline or jamming during print job',
    severity: 'medium',
    description:
      'Print queue stalled or paper feed error reported by desk staff.',
    icon: Printer,
  },
  {
    label: 'CCTV Feed / Camera Down',
    title: 'CCTV camera feed offline or not visible on NVR',
    severity: 'high',
    description:
      'Camera stream disconnected or showing black screen on security monitor.',
    icon: Camera,
  },
  {
    label: 'HIS / LIS / PACS Access Error',
    title: 'Unable to access HIS / LIS / PACS medical software',
    severity: 'critical',
    description:
      'Clinical or diagnostic portal timing out or failing authentication on this terminal.',
    icon: Stethoscope,
  },
];

export function StaffHelpdeskView({
  departments,
  devices,
  defaultReporter,
  onSubmitIssue,
  onAskAiWithPrompt,
  onOpenAddDevice,
}: StaffHelpdeskViewProps) {
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [deviceId, setDeviceId] = useState<string>(devices[0]?.id || '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<IssueSeverity>('medium');
  const [reportedBy, setReportedBy] = useState(
    defaultReporter || 'College Faculty / Staff'
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const deptOptions = useMemo(() => {
    const names = new Set<string>();
    for (const d of departments) {
      if (d.name.trim()) names.add(d.name.trim());
    }
    for (const dev of devices) {
      if (dev.department.trim()) names.add(dev.department.trim());
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [departments, devices]);

  const filteredDevices = useMemo(() => {
    if (selectedDept === 'all') return devices;
    return devices.filter(
      (d) => d.department.trim().toLowerCase() === selectedDept.toLowerCase()
    );
  }, [devices, selectedDept]);

  const effectiveDeviceId = useMemo(() => {
    if (filteredDevices.some((d) => d.id === deviceId)) return deviceId;
    return filteredDevices[0]?.id || '';
  }, [filteredDevices, deviceId]);

  function applyTemplate(tpl: (typeof COMMON_ISSUE_TEMPLATES)[number]) {
    setTitle(tpl.title);
    setSeverity(tpl.severity);
    setDescription(tpl.description);
    setErrors((prev) => ({ ...prev, title: '', description: '' }));
    setSubmittedMessage(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: IssueFormValues = {
      deviceId: effectiveDeviceId,
      title: title.trim(),
      description: description.trim(),
      severity,
      status: 'open',
      reportedBy: reportedBy.trim() || 'Medical College Staff',
    };

    const validationErrors = validateIssueInput(payload);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    setSubmittedMessage(null);
    try {
      await onSubmitIssue(payload);
      const target = devices.find((d) => d.id === effectiveDeviceId);
      setSubmittedMessage(
        `Ticket logged for ${target?.name || 'selected device'}. The IT Helpdesk team can now track and resolve it.`
      );
      setTitle('');
      setDescription('');
      setSeverity('medium');
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to submit IT issue.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleAskAi() {
    const dev = devices.find((d) => d.id === effectiveDeviceId);
    const deptLabel =
      selectedDept !== 'all' ? selectedDept : dev?.department || 'Campus';
    const prompt = [
      `Department: ${deptLabel}.`,
      dev
        ? `Device: ${dev.name} (${dev.category}, IP ${dev.ipAddress}, Location: ${dev.location}, Power: ${dev.powerStatus}, Internet: ${dev.internetStatus}).`
        : '',
      title.trim() ? `Problem: ${title.trim()}.` : '',
      description.trim() ? `Details: ${description.trim()}` : '',
      'Please give quick troubleshooting steps I can safely try before raising a ticket.',
    ]
      .filter(Boolean)
      .join(' ');
    onAskAiWithPrompt(prompt);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Quick Staff Issue Presets & Guidance */}
      <div className="lg:col-span-5 space-y-4">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Staff IT Helpdesk Portal
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Faculty, doctors, lab technicians, and ward staff can select a
              common issue below or describe a hardware/network fault to alert
              the IT department.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Quick Problem Templates
            </p>
            <div className="space-y-2">
              {COMMON_ISSUE_TEMPLATES.map((tpl) => {
                const Icon = tpl.icon;
                return (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className="w-full flex items-center gap-3 p-3 text-left rounded-lg border border-slate-200 dark:border-slate-800 hover:border-teal-600 dark:hover:border-teal-500 hover:bg-teal-50/40 dark:hover:bg-teal-950/20 transition-colors"
                  >
                    <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-teal-700 dark:text-teal-400 shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {tpl.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {tpl.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Need instant troubleshooting first?
            </span>
            <button
              type="button"
              onClick={handleAskAi}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0"
            >
              <BotMessageSquare className="w-3.5 h-3.5" />
              Ask AI Assistant
            </button>
          </div>
        </section>
      </div>

      {/* Right: Raise Issue Form */}
      <div className="lg:col-span-7">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Raise a New IT Support Issue
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select your department and equipment so the IT team sees the exact
              room, IP, and MAC details.
            </p>
          </div>

          {devices.length === 0 ? (
            <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 space-y-3">
              <p className="text-sm text-slate-700 dark:text-slate-300">
                No college devices are registered yet. Register at least one PC,
                printer, CCTV, router, or switch before raising device tickets.
              </p>
              <button
                type="button"
                onClick={onOpenAddDevice}
                className="px-4 py-2 text-xs font-medium text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors"
              >
                Register First Device
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {submittedMessage && (
                <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{submittedMessage}</span>
                </div>
              )}

              {submitError && (
                <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="helpdesk-dept"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Department / Wing
                  </label>
                  <select
                    id="helpdesk-dept"
                    value={selectedDept}
                    onChange={(e) => setSelectedDept(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    <option value="all">All Departments</option>
                    {deptOptions.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="helpdesk-device"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Affected Equipment
                  </label>
                  <select
                    id="helpdesk-device"
                    value={effectiveDeviceId}
                    onChange={(e) => {
                      setDeviceId(e.target.value);
                      setErrors((prev) => ({ ...prev, deviceId: '' }));
                    }}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    {filteredDevices.length === 0 ? (
                      <option value="">No devices in this department</option>
                    ) : (
                      filteredDevices.map((dev) => (
                        <option key={dev.id} value={dev.id}>
                          {dev.name} — {dev.location} ({dev.ipAddress})
                        </option>
                      ))
                    )}
                  </select>
                  {errors.deviceId && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.deviceId}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="helpdesk-title"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  What is the issue?
                </label>
                <input
                  id="helpdesk-title"
                  type="text"
                  maxLength={ISSUE_LIMITS.titleMax}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setErrors((prev) => ({ ...prev, title: '' }));
                  }}
                  placeholder="e.g. Lab printer offline or no internet in Pathology bay"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
                {errors.title && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.title}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="helpdesk-reporter"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Your Name & Role (Doctor / Faculty / Staff)
                  </label>
                  <input
                    id="helpdesk-reporter"
                    type="text"
                    maxLength={ISSUE_LIMITS.reportedByMax}
                    value={reportedBy}
                    onChange={(e) => {
                      setReportedBy(e.target.value);
                      setErrors((prev) => ({ ...prev, reportedBy: '' }));
                    }}
                    placeholder="e.g. Dr. Mehta · Radiology"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  {errors.reportedBy && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.reportedBy}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="helpdesk-severity"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Urgency / Clinical Impact
                  </label>
                  <select
                    id="helpdesk-severity"
                    value={severity}
                    onChange={(e) =>
                      setSeverity(e.target.value as IssueSeverity)
                    }
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  >
                    <option value="low">Low — Routine maintenance</option>
                    <option value="medium">
                      Medium — Workaround available
                    </option>
                    <option value="high">
                      High — Lab or classroom disrupted
                    </option>
                    <option value="critical">
                      Critical — Urgent OPD / diagnostic impact
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="helpdesk-desc"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Additional Details (Error message, room desk, or symptoms)
                </label>
                <textarea
                  id="helpdesk-desc"
                  rows={4}
                  maxLength={ISSUE_LIMITS.descriptionMax}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setErrors((prev) => ({ ...prev, description: '' }));
                  }}
                  placeholder="Describe what happened or any error code shown on screen..."
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.description}
                  </p>
                )}
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleAskAi}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/40 hover:bg-teal-100 dark:hover:bg-teal-950/70 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <BotMessageSquare className="w-4 h-4" />
                  Troubleshoot with AI First
                </button>

                <button
                  type="submit"
                  disabled={submitting || !effectiveDeviceId}
                  className="inline-flex items-center gap-2 px-5 py-2 text-xs font-medium text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Submitting Ticket...' : 'Submit IT Issue'}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
