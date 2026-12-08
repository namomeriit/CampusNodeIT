import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  DEVICE_LIMITS,
  normalizeMacAddress,
  validateDeviceInput,
} from '../lib/validation';
import type {
  Department,
  Device,
  DeviceCategory,
  DeviceFormValues,
} from '../types';

interface DeviceFormModalProps {
  isOpen: boolean;
  editingDevice: Device | null;
  defaultCategory?: DeviceCategory;
  departments: Department[];
  defaultDepartment?: string;
  onClose: () => void;
  onSubmit: (values: DeviceFormValues, existingId?: string) => Promise<void>;
}

const INITIAL_VALUES: DeviceFormValues = {
  name: '',
  category: 'pc',
  department: '',
  location: '',
  ipAddress: '',
  macAddress: '',
  powerStatus: 'on',
  internetStatus: 'connected',
  notes: '',
};

export function DeviceFormModal({
  isOpen,
  editingDevice,
  defaultCategory = 'pc',
  departments,
  defaultDepartment = '',
  onClose,
  onSubmit,
}: DeviceFormModalProps) {
  const [values, setValues] = useState<DeviceFormValues>(INITIAL_VALUES);
  const [customDeptMode, setCustomDeptMode] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingDevice) {
      setValues({
        name: editingDevice.name,
        category: editingDevice.category,
        department: editingDevice.department || '',
        location: editingDevice.location,
        ipAddress: editingDevice.ipAddress,
        macAddress: editingDevice.macAddress,
        powerStatus: editingDevice.powerStatus,
        internetStatus: editingDevice.internetStatus,
        notes: editingDevice.notes,
      });
      setCustomDeptMode(false);
    } else {
      setValues({
        ...INITIAL_VALUES,
        category: defaultCategory,
        department: defaultDepartment,
      });
      setCustomDeptMode(departments.length === 0);
    }
    setErrors({});
    setSubmitError(null);
  }, [isOpen, editingDevice, defaultCategory, defaultDepartment, departments.length]);

  if (!isOpen) return null;

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned: DeviceFormValues = {
      ...values,
      name: values.name.trim(),
      department: values.department.trim(),
      location: values.location.trim(),
      ipAddress: values.ipAddress.trim(),
      macAddress: values.macAddress.trim().toUpperCase(),
      notes: values.notes.trim(),
    };

    const validationErrors = validateDeviceInput(cleaned);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit(cleaned, editingDevice?.id);
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to save device.'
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
      aria-labelledby="device-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2
            id="device-modal-title"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            {editingDevice ? 'Edit Device Details' : 'Register New IT Device'}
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

        <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
          {submitError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
              {submitError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="device-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Hostname / Device Label
              </label>
              <input
                id="device-name"
                type="text"
                maxLength={DEVICE_LIMITS.nameMax}
                value={values.name}
                onChange={(e) => {
                  setValues((prev) => ({ ...prev, name: e.target.value }));
                  setErrors((prev) => ({ ...prev, name: '' }));
                }}
                placeholder="e.g. CS-LAB1-PC-04"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.name && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="device-category"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Device Type
              </label>
              <select
                id="device-category"
                value={values.category}
                onChange={(e) =>
                  setValues((prev) => ({
                    ...prev,
                    category: e.target.value as DeviceCategory,
                  }))
                }
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="pc">PC / Workstation</option>
                <option value="printer">Printer</option>
                <option value="cctv">CCTV Camera</option>
                <option value="router">Router</option>
                <option value="switch">Network Switch</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="device-department"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Department
                </label>
                {departments.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCustomDeptMode((prev) => !prev)}
                    className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    {customDeptMode ? 'Select existing' : '+ New department'}
                  </button>
                )}
              </div>
              {customDeptMode || departments.length === 0 ? (
                <input
                  id="device-department"
                  type="text"
                  maxLength={DEVICE_LIMITS.departmentMax}
                  value={values.department}
                  onChange={(e) => {
                    setValues((prev) => ({ ...prev, department: e.target.value }));
                    setErrors((prev) => ({ ...prev, department: '' }));
                  }}
                  placeholder="e.g. Computer Science"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              ) : (
                <select
                  id="device-department"
                  value={values.department}
                  onChange={(e) => {
                    setValues((prev) => ({ ...prev, department: e.target.value }));
                    setErrors((prev) => ({ ...prev, department: '' }));
                  }}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="">Unassigned</option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={dept.name}>
                      {dept.name}
                    </option>
                  ))}
                  {values.department &&
                    !departments.some((d) => d.name === values.department) && (
                      <option value={values.department}>
                        {values.department}
                      </option>
                    )}
                </select>
              )}
              {errors.department && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.department}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="device-location"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Building & Room / Location
              </label>
              <input
                id="device-location"
                type="text"
                maxLength={DEVICE_LIMITS.locationMax}
                value={values.location}
                onChange={(e) => {
                  setValues((prev) => ({ ...prev, location: e.target.value }));
                  setErrors((prev) => ({ ...prev, location: '' }));
                }}
                placeholder="e.g. Block A · CS Lab 101"
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.location && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.location}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="device-ip"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                IPv4 Address
              </label>
              <input
                id="device-ip"
                type="text"
                maxLength={DEVICE_LIMITS.ipMax}
                value={values.ipAddress}
                onChange={(e) => {
                  setValues((prev) => ({ ...prev, ipAddress: e.target.value }));
                  setErrors((prev) => ({ ...prev, ipAddress: '' }));
                }}
                placeholder="192.168.10.25"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.ipAddress && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.ipAddress}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="device-mac"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                MAC Address
              </label>
              <input
                id="device-mac"
                type="text"
                maxLength={DEVICE_LIMITS.macLength}
                value={values.macAddress}
                onChange={(e) => {
                  const formatted = normalizeMacAddress(e.target.value);
                  setValues((prev) => ({ ...prev, macAddress: formatted }));
                  setErrors((prev) => ({ ...prev, macAddress: '' }));
                }}
                placeholder="00:1A:2B:3C:4D:5E"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.macAddress && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.macAddress}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Power Status
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() =>
                    setValues((prev) => ({ ...prev, powerStatus: 'on' }))
                  }
                  className={`py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    values.powerStatus === 'on'
                      ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  Powered ON
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setValues((prev) => ({ ...prev, powerStatus: 'off' }))
                  }
                  className={`py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    values.powerStatus === 'off'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  Powered OFF
                </button>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Internet Connection
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() =>
                    setValues((prev) => ({
                      ...prev,
                      internetStatus: 'connected',
                    }))
                  }
                  className={`py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    values.internetStatus === 'connected'
                      ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  Connected
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setValues((prev) => ({
                      ...prev,
                      internetStatus: 'disconnected',
                    }))
                  }
                  className={`py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    values.internetStatus === 'disconnected'
                      ? 'bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  Not Connected
                </button>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="device-notes"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Switch Port / VLAN / Hardware Notes
            </label>
            <textarea
              id="device-notes"
              rows={3}
              maxLength={DEVICE_LIMITS.notesMax}
              value={values.notes}
              onChange={(e) => {
                setValues((prev) => ({ ...prev, notes: e.target.value }));
                setErrors((prev) => ({ ...prev, notes: '' }));
              }}
              placeholder="e.g. VLAN 10 · Switch Port Gi1/0/14 · Dell OptiPlex 7090"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {errors.notes && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.notes}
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
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {submitting
                ? 'Saving...'
                : editingDevice
                  ? 'Save Changes'
                  : 'Add Device'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
