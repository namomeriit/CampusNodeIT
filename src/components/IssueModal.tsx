import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ISSUE_LIMITS, validateIssueInput } from '../lib/validation';
import type {
  Device,
  IssueFormValues,
  IssueSeverity,
  IssueStatus,
} from '../types';

interface IssueModalProps {
  isOpen: boolean;
  devices: Device[];
  preselectedDeviceId?: string;
  prefillData?: {
    title: string;
    severity: IssueSeverity;
    description: string;
  } | null;
  defaultReporter: string;
  onClose: () => void;
  onSubmit: (values: IssueFormValues) => Promise<void>;
}

export function IssueModal({
  isOpen,
  devices,
  preselectedDeviceId,
  prefillData,
  defaultReporter,
  onClose,
  onSubmit,
}: IssueModalProps) {
  const [values, setValues] = useState<IssueFormValues>({
    deviceId: '',
    title: '',
    description: '',
    severity: 'medium',
    status: 'open',
    reportedBy: defaultReporter,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setValues({
      deviceId: preselectedDeviceId || devices[0]?.id || '',
      title: prefillData?.title || '',
      description: prefillData?.description || '',
      severity: prefillData?.severity || 'medium',
      status: 'open',
      reportedBy: defaultReporter || 'Medical College Staff',
    });
    setErrors({});
    setSubmitError(null);
  }, [isOpen, preselectedDeviceId, prefillData, devices, defaultReporter]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned: IssueFormValues = {
      ...values,
      title: values.title.trim(),
      description: values.description.trim(),
      reportedBy: values.reportedBy.trim() || 'IT Technician',
    };

    const validationErrors = validateIssueInput(cleaned);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit(cleaned);
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to log issue.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="issue-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2
            id="issue-modal-title"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            Log Device Issue
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {submitError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
              {submitError}
            </div>
          )}

          <div>
            <label
              htmlFor="issue-device"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Affected Device
            </label>
            <select
              id="issue-device"
              value={values.deviceId}
              onChange={(e) => {
                setValues((prev) => ({ ...prev, deviceId: e.target.value }));
                setErrors((prev) => ({ ...prev, deviceId: '' }));
              }}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {devices.map((device) => (
                <option key={device.id} value={device.id}>
                  {device.name} ({device.ipAddress}) — {device.location}
                </option>
              ))}
            </select>
            {errors.deviceId && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.deviceId}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="issue-title"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Issue Summary
            </label>
            <input
              id="issue-title"
              type="text"
              maxLength={ISSUE_LIMITS.titleMax}
              value={values.title}
              onChange={(e) => {
                setValues((prev) => ({ ...prev, title: e.target.value }));
                setErrors((prev) => ({ ...prev, title: '' }));
              }}
              placeholder="e.g. No DHCP lease on Ethernet port"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                htmlFor="issue-severity"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Severity
              </label>
              <select
                id="issue-severity"
                value={values.severity}
                onChange={(e) =>
                  setValues((prev) => ({
                    ...prev,
                    severity: e.target.value as IssueSeverity,
                  }))
                }
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="issue-status"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Initial Status
              </label>
              <select
                id="issue-status"
                value={values.status}
                onChange={(e) =>
                  setValues((prev) => ({
                    ...prev,
                    status: e.target.value as IssueStatus,
                  }))
                }
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="issue-reporter"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Reported By
            </label>
            <input
              id="issue-reporter"
              type="text"
              maxLength={ISSUE_LIMITS.reportedByMax}
              value={values.reportedBy}
              onChange={(e) => {
                setValues((prev) => ({ ...prev, reportedBy: e.target.value }));
                setErrors((prev) => ({ ...prev, reportedBy: '' }));
              }}
              placeholder="Lab technician or faculty name"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {errors.reportedBy && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.reportedBy}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="issue-description"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Diagnostic Details & Troubleshooting Steps
            </label>
            <textarea
              id="issue-description"
              rows={3}
              maxLength={ISSUE_LIMITS.descriptionMax}
              value={values.description}
              onChange={(e) => {
                setValues((prev) => ({ ...prev, description: e.target.value }));
                setErrors((prev) => ({ ...prev, description: '' }));
              }}
              placeholder="Ping results, cable/switch port tested, or error code..."
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.description}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || devices.length === 0}
              className="px-4 py-2 text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {submitting ? 'Logging...' : 'Log Issue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
