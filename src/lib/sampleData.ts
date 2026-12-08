import type {
  DepartmentFormValues,
  DeviceFormValues,
  IssueSeverity,
  IssueStatus,
} from '../types';

export interface SampleDeviceSeed extends DeviceFormValues {
  sampleIssue?: {
    title: string;
    description: string;
    severity: IssueSeverity;
    status: IssueStatus;
  };
}

export const SAMPLE_DEPARTMENTS: DepartmentFormValues[] = [
  { name: 'Anatomy & Histology Lab', headName: 'Dr. R. Sharma (HOD)' },
  { name: 'Pathology & Diagnostics', headName: 'Dr. M. Nair (Lab Lead)' },
  { name: 'Radiology & PACS', headName: 'Dr. K. Iyer' },
  { name: 'OPD & Hospital Reception', headName: 'Nursing Superintendent' },
  { name: 'Medical Library & E-Learning', headName: 'Chief Medical Librarian' },
  { name: 'Core IT & Campus Security', headName: 'IT Helpdesk Team' },
];

export const SAMPLE_CAMPUS_DEVICES: SampleDeviceSeed[] = [
  {
    name: 'ANAT-LAB-PC-01',
    category: 'pc',
    department: 'Anatomy & Histology Lab',
    location: 'Academic Block · Anatomy Lab 1',
    ipAddress: '192.168.10.101',
    macAddress: '4C:CC:6A:12:89:A1',
    powerStatus: 'on',
    internetStatus: 'connected',
    notes: 'Digital Microscopy & 3D Atlas Workstation · Port Gi1/0/4',
  },
  {
    name: 'PATH-LIS-PC-08',
    category: 'pc',
    department: 'Pathology & Diagnostics',
    location: 'Diagnostic Wing · Hematology Bay',
    ipAddress: '192.168.10.114',
    macAddress: '4C:CC:6A:12:89:AE',
    powerStatus: 'on',
    internetStatus: 'disconnected',
    notes: 'LIS Lab Result Entry PC · Wall RJ45 jack #14 amber link LED',
    sampleIssue: {
      title: 'LIS terminal unable to connect to hospital intranet',
      description:
        'Workstation powers on cleanly but cannot reach LIS server or DHCP gateway 192.168.10.1. Lab reports delayed.',
      severity: 'high',
      status: 'open',
    },
  },
  {
    name: 'OPD-DESK-PRINTER-02',
    category: 'printer',
    department: 'OPD & Hospital Reception',
    location: 'Hospital Block · Ground Floor OPD',
    ipAddress: '192.168.20.15',
    macAddress: 'D4:C9:EF:40:21:08',
    powerStatus: 'on',
    internetStatus: 'connected',
    notes: 'HP LaserJet Pro M404dn · Prescription & OPD Token Desk',
    sampleIssue: {
      title: 'Tray 2 paper pickup roller slipping during OPD rush',
      description:
        'Intermittent paper jam warning on multi-page patient summary printouts.',
      severity: 'medium',
      status: 'in_progress',
    },
  },
  {
    name: 'RAD-PACS-PRINT-01',
    category: 'printer',
    department: 'Radiology & PACS',
    location: 'Imaging Wing · Console Room 2',
    ipAddress: '192.168.20.22',
    macAddress: '00:00:AA:92:1B:44',
    powerStatus: 'off',
    internetStatus: 'disconnected',
    notes: 'Radiology Report Laser Station · Needs fuser unit check',
    sampleIssue: {
      title: 'Printer powers off 30 seconds after warmup',
      description:
        'Unit trips during warmup before printing X-ray/CT report sheets. Needs bench power inspection.',
      severity: 'critical',
      status: 'open',
    },
  },
  {
    name: 'ICU-CORR-CAM-01',
    category: 'cctv',
    department: 'Core IT & Campus Security',
    location: 'Hospital Block · 2nd Floor ICU Corridor',
    ipAddress: '10.10.50.11',
    macAddress: 'B4:A3:82:77:0F:12',
    powerStatus: 'on',
    internetStatus: 'connected',
    notes: 'Hikvision 4MP PoE Dome · NVR Channel 1 · VLAN 50',
  },
  {
    name: 'LIB-STUDY-CAM-04',
    category: 'cctv',
    department: 'Medical Library & E-Learning',
    location: 'Central Medical Library · Reading Hall',
    ipAddress: '10.10.50.28',
    macAddress: 'B4:A3:82:77:14:9C',
    powerStatus: 'on',
    internetStatus: 'disconnected',
    notes: 'PoE injector active but RTSP stream dropping from NVR-02',
    sampleIssue: {
      title: 'Library CCTV feed offline on Security NVR',
      description:
        'Camera IR ring powers on, but video feed timed out from VLAN 50 NVR.',
      severity: 'high',
      status: 'open',
    },
  },
  {
    name: 'HOSP-CORE-RTR-01',
    category: 'router',
    department: 'Core IT & Campus Security',
    location: 'Hospital Server Room · Rack 01 U2',
    ipAddress: '192.168.1.1',
    macAddress: '00:1E:13:88:AA:01',
    powerStatus: 'on',
    internetStatus: 'connected',
    notes: 'Dual ISP failover gateway · Medical College + Hospital LAN',
  },
  {
    name: 'ACADEMIC-SW-24P',
    category: 'switch',
    department: 'Anatomy & Histology Lab',
    location: 'Academic Block · IDF Closet 1',
    ipAddress: '192.168.1.14',
    macAddress: '70:DF:2F:55:90:3C',
    powerStatus: 'on',
    internetStatus: 'connected',
    notes: 'Cisco Catalyst 24-Port PoE+ · Trunk uplink to HOSP-CORE-RTR-01',
  },
];
