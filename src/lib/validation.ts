import type {
  DepartmentFormValues,
  DeviceCategory,
  DeviceFormValues,
  InternetStatus,
  IssueFormValues,
  IssueSeverity,
  IssueStatus,
  PowerStatus,
} from '../types';

export const VALID_CATEGORIES: readonly DeviceCategory[] = [
  'pc',
  'printer',
  'cctv',
  'router',
  'switch',
] as const;

export const VALID_POWER_STATUS: readonly PowerStatus[] = ['on', 'off'] as const;
export const VALID_INTERNET_STATUS: readonly InternetStatus[] = [
  'connected',
  'disconnected',
] as const;
export const VALID_SEVERITIES: readonly IssueSeverity[] = [
  'low',
  'medium',
  'high',
  'critical',
] as const;
export const VALID_ISSUE_STATUSES: readonly IssueStatus[] = [
  'open',
  'in_progress',
  'resolved',
] as const;

export const DEPARTMENT_LIMITS = {
  nameMin: 1,
  nameMax: 80,
  headNameMax: 80,
} as const;

export const DEVICE_LIMITS = {
  nameMin: 1,
  nameMax: 80,
  departmentMax: 80,
  locationMin: 1,
  locationMax: 100,
  ipMin: 7,
  ipMax: 45,
  macLength: 17,
  notesMax: 500,
} as const;

export const ISSUE_LIMITS = {
  titleMin: 1,
  titleMax: 120,
  descriptionMax: 1000,
  reportedByMin: 1,
  reportedByMax: 80,
} as const;

// Synchronized verbatim with firebase-blueprint.json and firestore.rules
export const IPV4_REGEX =
  /^((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
export const MAC_REGEX = /^([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$/;
export const DOC_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export function normalizeMacAddress(raw: string): string {
  const hex = raw.replace(/[^0-9A-Fa-f]/g, '').toUpperCase().slice(0, 12);
  const pairs = hex.match(/.{1,2}/g);
  return pairs ? pairs.join(':') : hex;
}

export function validateDepartmentInput(
  values: DepartmentFormValues
): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = values.name.trim();
  const headName = values.headName.trim();

  if (
    name.length < DEPARTMENT_LIMITS.nameMin ||
    name.length > DEPARTMENT_LIMITS.nameMax
  ) {
    errors.name = `Department name must be 1 to ${DEPARTMENT_LIMITS.nameMax} characters.`;
  }
  if (headName.length > DEPARTMENT_LIMITS.headNameMax) {
    errors.headName = `Coordinator name cannot exceed ${DEPARTMENT_LIMITS.headNameMax} characters.`;
  }

  return errors;
}

export function validateDeviceInput(values: DeviceFormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = values.name.trim();
  const department = values.department.trim();
  const location = values.location.trim();
  const ip = values.ipAddress.trim();
  const mac = values.macAddress.trim().toUpperCase();
  const notes = values.notes.trim();

  if (name.length < DEVICE_LIMITS.nameMin || name.length > DEVICE_LIMITS.nameMax) {
    errors.name = `Device name must be 1 to ${DEVICE_LIMITS.nameMax} characters.`;
  }
  if (!VALID_CATEGORIES.includes(values.category)) {
    errors.category = 'Select a valid device category.';
  }
  if (department.length > DEVICE_LIMITS.departmentMax) {
    errors.department = `Department cannot exceed ${DEVICE_LIMITS.departmentMax} characters.`;
  }
  if (
    location.length < DEVICE_LIMITS.locationMin ||
    location.length > DEVICE_LIMITS.locationMax
  ) {
    errors.location = `Location must be 1 to ${DEVICE_LIMITS.locationMax} characters.`;
  }
  if (!IPV4_REGEX.test(ip) || ip.length > DEVICE_LIMITS.ipMax) {
    errors.ipAddress = 'Enter a valid IPv4 address (e.g., 192.168.10.25).';
  }
  if (mac.length !== DEVICE_LIMITS.macLength || !MAC_REGEX.test(mac)) {
    errors.macAddress = 'Enter a valid MAC address (e.g., 00:1A:2B:3C:4D:5E).';
  }
  if (!VALID_POWER_STATUS.includes(values.powerStatus)) {
    errors.powerStatus = 'Select a valid power status.';
  }
  if (!VALID_INTERNET_STATUS.includes(values.internetStatus)) {
    errors.internetStatus = 'Select a valid internet status.';
  }
  if (notes.length > DEVICE_LIMITS.notesMax) {
    errors.notes = `Notes cannot exceed ${DEVICE_LIMITS.notesMax} characters.`;
  }

  return errors;
}

export function validateIssueInput(values: IssueFormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  const title = values.title.trim();
  const description = values.description.trim();
  const reportedBy = values.reportedBy.trim();

  if (!values.deviceId || !DOC_ID_REGEX.test(values.deviceId)) {
    errors.deviceId = 'Select a valid target device.';
  }
  if (title.length < ISSUE_LIMITS.titleMin || title.length > ISSUE_LIMITS.titleMax) {
    errors.title = `Issue title must be 1 to ${ISSUE_LIMITS.titleMax} characters.`;
  }
  if (description.length > ISSUE_LIMITS.descriptionMax) {
    errors.description = `Description cannot exceed ${ISSUE_LIMITS.descriptionMax} characters.`;
  }
  if (!VALID_SEVERITIES.includes(values.severity)) {
    errors.severity = 'Select a valid severity level.';
  }
  if (!VALID_ISSUE_STATUSES.includes(values.status)) {
    errors.status = 'Select a valid issue status.';
  }
  if (
    reportedBy.length < ISSUE_LIMITS.reportedByMin ||
    reportedBy.length > ISSUE_LIMITS.reportedByMax
  ) {
    errors.reportedBy = `Reporter name must be 1 to ${ISSUE_LIMITS.reportedByMax} characters.`;
  }

  return errors;
}

export function formatCategoryLabel(category: DeviceCategory): string {
  switch (category) {
    case 'pc':
      return 'PC / Workstation';
    case 'printer':
      return 'Printer';
    case 'cctv':
      return 'CCTV Camera';
    case 'router':
      return 'Router';
    case 'switch':
      return 'Network Switch';
  }
}

export function formatIssueStatusLabel(status: IssueStatus): string {
  switch (status) {
    case 'open':
      return 'Open';
    case 'in_progress':
      return 'In Progress';
    case 'resolved':
      return 'Resolved';
  }
}

export function formatSeverityLabel(severity: IssueSeverity): string {
  switch (severity) {
    case 'low':
      return 'Low';
    case 'medium':
      return 'Medium';
    case 'high':
      return 'High';
    case 'critical':
      return 'Critical';
  }
}
