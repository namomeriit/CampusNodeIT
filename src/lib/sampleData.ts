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
  { name: 'Computer Science', headName: 'Prof. R. Sharma' },
  { name: 'Administration', headName: 'Office Registrar' },
  { name: 'Central Library', headName: 'Chief Librarian' },
  { name: 'Campus Security', headName: 'Security Control' },
  { name: 'Core IT & Networking', headName: 'IT Infrastructure Lead' },
];

export const SAMPLE_CAMPUS_DEVICES: SampleDeviceSeed[] = [
  {
    name: 'CS-LAB1-PC-01',
    category: 'pc',
    department: 'Computer Science',
    location: 'Block A · CS Lab 101',
    ipAddress: '192.168.10.101',
    macAddress: '4C:CC:6A:12:89:A1',
    powerStatus: 'on',
    internetStatus: 'connected',
    notes: 'Dell OptiPlex 7090 · Ubuntu/Win11 dual boot · Port Gi1/0/4',
  },
  {
    name: 'CS-LAB1-PC-14',
    category: 'pc',
    department: 'Computer Science',
    location: 'Block A · CS Lab 101',
    ipAddress: '192.168.10.114',
    macAddress: '4C:CC:6A:12:89:AE',
    powerStatus: 'on',
    internetStatus: 'disconnected',
    notes: 'Wall RJ45 jack #14 suspected loose patch cable',
    sampleIssue: {
      title: 'No DHCP lease on Ethernet port',
      description:
        'Workstation powers on cleanly but fails to reach college gateway 192.168.10.1. Link LED amber on switch port.',
      severity: 'high',
      status: 'open',
    },
  },
  {
    name: 'ADMIN-HP-M404',
    category: 'printer',
    department: 'Administration',
    location: 'Admin Block · Principal Office',
    ipAddress: '192.168.20.15',
    macAddress: 'D4:C9:EF:40:21:08',
    powerStatus: 'on',
    internetStatus: 'connected',
    notes: 'HP LaserJet Pro M404dn · Static reservation on VLAN 20',
    sampleIssue: {
      title: 'Tray 2 paper pickup roller slipping',
      description:
        'Intermittent paper jam warning on multi-page exam print jobs.',
      severity: 'medium',
      status: 'in_progress',
    },
  },
  {
    name: 'LIB-XEROX-WC',
    category: 'printer',
    department: 'Central Library',
    location: 'Central Library · Ground Floor',
    ipAddress: '192.168.20.22',
    macAddress: '00:00:AA:92:1B:44',
    powerStatus: 'off',
    internetStatus: 'disconnected',
    notes: 'Shared student print station · Needs fuser unit check',
    sampleIssue: {
      title: 'Power supply trip after fuser warmup',
      description:
        'Unit shuts off 30 seconds after boot. Replaced power cord; needs bench inspection.',
      severity: 'critical',
      status: 'open',
    },
  },
  {
    name: 'CAM-MAINGATE-01',
    category: 'cctv',
    department: 'Campus Security',
    location: 'Campus Main Gate · Pole 1',
    ipAddress: '10.10.50.11',
    macAddress: 'B4:A3:82:77:0F:12',
    powerStatus: 'on',
    internetStatus: 'connected',
    notes: 'Hikvision 4MP PoE Bullet · NVR Channel 1 · VLAN 50',
  },
  {
    name: 'CAM-HOSTEL-CORR-04',
    category: 'cctv',
    department: 'Campus Security',
    location: 'North Hostel · 2nd Floor Wing',
    ipAddress: '10.10.50.28',
    macAddress: 'B4:A3:82:77:14:9C',
    powerStatus: 'on',
    internetStatus: 'disconnected',
    notes: 'PoE injector active but RTSP stream dropping from NVR',
    sampleIssue: {
      title: 'RTSP stream offline on NVR-02',
      description:
        'Camera infrared ring lights up at night, but ping times out from VLAN 50 NVR.',
      severity: 'high',
      status: 'open',
    },
  },
  {
    name: 'CORE-RTR-MAIN',
    category: 'router',
    department: 'Core IT & Networking',
    location: 'Server Room · Rack 01 U2',
    ipAddress: '192.168.1.1',
    macAddress: '00:1E:13:88:AA:01',
    powerStatus: 'on',
    internetStatus: 'connected',
    notes: 'Dual ISP failover gateway · Fiber Primary + Leased Backup',
  },
  {
    name: 'BLK-A-SW-24P',
    category: 'switch',
    department: 'Computer Science',
    location: 'Block A · IDF Closet 1',
    ipAddress: '192.168.1.14',
    macAddress: '70:DF:2F:55:90:3C',
    powerStatus: 'on',
    internetStatus: 'connected',
    notes: 'Cisco Catalyst 24-Port PoE+ · Trunk uplink to CORE-RTR-MAIN',
  },
];
