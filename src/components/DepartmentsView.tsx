import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEPARTMENT_LIMITS,
  validateDepartmentInput,
} from '../lib/validation';
import type {
  Department,
  DepartmentFormValues,
  Device,
  DeviceIssue,
} from '../types';

interface DepartmentsViewProps {
  departments: Department[];
  devices: Device[];
  issues: DeviceIssue[];
  loading: boolean;
  onSaveDepartment: (
    values: DepartmentFormValues,
    existingId?: string
  ) => Promise<void>;
  onDeleteDepartment: (department: Department) => Promise<void>;
  onOpenDepartmentDevices: (departmentName: string) => void;
}

export function DepartmentsView({
  departments,
  devices,
  issues,
  loading,
  onSaveDepartment,
  onDeleteDepartment,
  onOpenDepartmentDevices,
}: DepartmentsViewProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [name, setName] = useState('');
  const [headName, setHeadName] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openIssueDeviceIds = new Map<string, number>();
  for (const issue of issues) {
    if (issue.status !== 'resolved') {
      openIssueDeviceIds.set(
        issue.deviceId,
        (openIssueDeviceIds.get(issue.deviceId) || 0) + 1
      );
    }
  }

  function openAddForm() {
    setEditingDept(null);
    setName('');
    setHeadName('');
    setErrors({});
    setFormOpen(true);
  }

  function openEditForm(dept: Department) {
    setEditingDept(dept);
    setName(dept.name);
    setHeadName(dept.headName);
    setErrors({});
    setFormOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned: DepartmentFormValues = {
      name: name.trim(),
      headName: headName.trim(),
    };
    const validationErrors = validateDepartmentInput(cleaned);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSaveDepartment(cleaned, editingDept?.id);
      setFormOpen(false);
      setEditingDept(null);
    } finally {
      setSubmitting(false);
    }
  }

  // Include any ad-hoc department names assigned on devices that aren't in the departments collection yet
  const knownNames = new Set(departments.map((d) => d.name.toLowerCase()));
  const adHocDepartmentNames = Array.from(
    new Set(
      devices
        .map((d) => d.department.trim())
        .filter((dept) => dept.length > 0 && !knownNames.has(dept.toLowerCase()))
    )
  ).sort((a, b) => a.localeCompare(b));

  const unassignedCount = devices.filter((d) => !d.department.trim()).length;

  function computeStats(deptName: string) {
    const matched = devices.filter(
      (d) => d.department.trim().toLowerCase() === deptName.toLowerCase()
    );
    const total = matched.length;
    const onCount = matched.filter((d) => d.powerStatus === 'on').length;
    const connectedCount = matched.filter(
      (d) => d.internetStatus === 'connected'
    ).length;
    let issueCount = 0;
    for (const d of matched) {
      issueCount += openIssueDeviceIds.get(d.id) || 0;
    }
    return { total, onCount, connectedCount, issueCount };
  }

  return (
    <div className="space-y-4">
      {/* Header & Add Department Bar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              College Departments & Units
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Organize PCs, printers, CCTV cameras, and network hardware by
              academic or administrative department.
              {unassignedCount > 0 && (
                <span className="ml-1 font-mono tabular-nums text-amber-600 dark:text-amber-400">
                  · {unassignedCount} unassigned{' '}
                  {unassignedCount === 1 ? 'device' : 'devices'}
                </span>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Department
          </button>
        </div>

        {formOpen && (
          <form
            onSubmit={handleSubmit}
            className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
          >
            <div>
              <label
                htmlFor="dept-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Department Name
              </label>
              <input
                id="dept-name"
                type="text"
                maxLength={DEPARTMENT_LIMITS.nameMax}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrors((prev) => ({ ...prev, name: '' }));
                }}
                placeholder="e.g. Mechanical Engineering"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.name && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="dept-head"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                HOD / Lab Coordinator (Optional)
              </label>
              <input
                id="dept-head"
                type="text"
                maxLength={DEPARTMENT_LIMITS.headNameMax}
                value={headName}
                onChange={(e) => {
                  setHeadName(e.target.value);
                  setErrors((prev) => ({ ...prev, headName: '' }));
                }}
                placeholder="e.g. Prof. A. Nair"
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {errors.headName && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {errors.headName}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {submitting
                  ? 'Saving...'
                  : editingDept
                    ? 'Save Changes'
                    : 'Create Department'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormOpen(false);
                  setEditingDept(null);
                }}
                aria-label="Cancel department form"
                className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Department Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 h-44 animate-pulse"
            />
          ))}
        </div>
      ) : departments.length === 0 && adHocDepartmentNames.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-6 py-14 text-center space-y-3">
          <Building2 className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              No departments created yet
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Add departments like Computer Science, Administration, Library, or
              Campus Security to track hardware health per building or faculty.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add First Department
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {departments.map((dept) => {
            const stats = computeStats(dept.name);
            const powerPct =
              stats.total > 0
                ? Math.round((stats.onCount / stats.total) * 100)
                : 0;
            const netPct =
              stats.total > 0
                ? Math.round((stats.connectedCount / stats.total) * 100)
                : 0;
            const isConfirming = confirmDeleteId === dept.id;

            return (
              <div
                key={dept.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {dept.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {dept.headName
                        ? `${dept.headName} · `
                        : ''}
                      <span className="font-mono tabular-nums">
                        {stats.total} {stats.total === 1 ? 'device' : 'devices'}
                      </span>
                    </p>
                  </div>

                  {isConfirming ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          void onDeleteDepartment(dept);
                        }}
                        className="px-2 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditForm(dept)}
                        title="Edit department"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(dept.id)}
                        title="Delete department"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Department Mini Animated Status Bars */}
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">
                        Power ON
                      </span>
                      <span className="text-slate-900 dark:text-slate-100">
                        {stats.onCount}/{stats.total}
                      </span>
                    </div>
                    <div className="relative h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        style={{ width: `${powerPct}%` }}
                        className="relative h-full bg-emerald-600 dark:bg-emerald-500 rounded-full overflow-hidden transition-[width] duration-300"
                      >
                        {stats.onCount > 0 && (
                          <div className="animate-status-flow absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent" />
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">
                        Internet Connected
                      </span>
                      <span className="text-slate-900 dark:text-slate-100">
                        {stats.connectedCount}/{stats.total}
                      </span>
                    </div>
                    <div className="relative h-2 w-full rounded-full bg-red-100 dark:bg-red-950/50 overflow-hidden">
                      <div
                        style={{ width: `${netPct}%` }}
                        className="relative h-full bg-blue-600 dark:bg-blue-500 rounded-full overflow-hidden transition-[width] duration-300"
                      >
                        {stats.connectedCount > 0 && (
                          <div className="animate-status-flow absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent" />
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  {stats.issueCount > 0 ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span className="font-mono tabular-nums">
                        {stats.issueCount}
                      </span>{' '}
                      {stats.issueCount === 1 ? 'Open Issue' : 'Open Issues'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      All Operational
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenDepartmentDevices(dept.name)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    View Devices
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {adHocDepartmentNames.map((deptName) => {
            const stats = computeStats(deptName);
            const powerPct =
              stats.total > 0
                ? Math.round((stats.onCount / stats.total) * 100)
                : 0;
            const netPct =
              stats.total > 0
                ? Math.round((stats.connectedCount / stats.total) * 100)
                : 0;

            return (
              <div
                key={`adhoc-${deptName}`}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {deptName}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                      {stats.total} {stats.total === 1 ? 'device' : 'devices'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">
                        Power ON
                      </span>
                      <span>
                        {stats.onCount}/{stats.total}
                      </span>
                    </div>
                    <div className="relative h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        style={{ width: `${powerPct}%` }}
                        className="h-full bg-emerald-600 dark:bg-emerald-500 rounded-full"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">
                        Internet Connected
                      </span>
                      <span>
                        {stats.connectedCount}/{stats.total}
                      </span>
                    </div>
                    <div className="relative h-2 w-full rounded-full bg-red-100 dark:bg-red-950/50 overflow-hidden">
                      <div
                        style={{ width: `${netPct}%` }}
                        className="h-full bg-blue-600 dark:bg-blue-500 rounded-full"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {stats.issueCount > 0
                      ? `${stats.issueCount} Open`
                      : 'Operational'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenDepartmentDevices(deptName)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    View Devices
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
