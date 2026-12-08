import type { Timestamp } from 'firebase/firestore';

export type DeviceCategory = 'pc' | 'printer' | 'cctv' | 'router' | 'switch';
export type PowerStatus = 'on' | 'off';
export type InternetStatus = 'connected' | 'disconnected';
export type IssueSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IssueStatus = 'open' | 'in_progress' | 'resolved';

export interface Department {
  id: string;
  ownerId: string;
  name: string;
  headName: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface DepartmentFormValues {
  name: string;
  headName: string;
}

export interface Device {
  id: string;
  ownerId: string;
  name: string;
  category: DeviceCategory;
  department: string;
  location: string;
  ipAddress: string;
  macAddress: string;
  powerStatus: PowerStatus;
  internetStatus: InternetStatus;
  notes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface DeviceFormValues {
  name: string;
  category: DeviceCategory;
  department: string;
  location: string;
  ipAddress: string;
  macAddress: string;
  powerStatus: PowerStatus;
  internetStatus: InternetStatus;
  notes: string;
}

export interface DeviceIssue {
  id: string;
  ownerId: string;
  deviceId: string;
  deviceName: string;
  title: string;
  description: string;
  severity: IssueSeverity;
  status: IssueStatus;
  reportedBy: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface IssueFormValues {
  deviceId: string;
  title: string;
  description: string;
  severity: IssueSeverity;
  status: IssueStatus;
  reportedBy: string;
}

export type ActiveNavSection =
  | 'all'
  | 'helpdesk'
  | 'pc'
  | 'printer'
  | 'cctv'
  | 'network'
  | 'departments'
  | 'issues';

export type StatusFilter =
  | 'all'
  | 'on'
  | 'off'
  | 'disconnected'
  | 'has_issues';
