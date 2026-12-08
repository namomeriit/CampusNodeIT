import { useEffect, useMemo, useState } from 'react';
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AlertCircle,
  BotMessageSquare,
  Building2,
  Camera,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Network,
  Plus,
  Printer,
  Router,
  Stethoscope,
  Sun,
  X,
} from 'lucide-react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './firebase';
import { SAMPLE_CAMPUS_DEVICES, SAMPLE_DEPARTMENTS } from './lib/sampleData';
import type {
  ActiveNavSection,
  Department,
  DepartmentFormValues,
  Device,
  DeviceCategory,
  DeviceFormValues,
  DeviceIssue,
  IssueFormValues,
  IssueStatus,
  StatusFilter,
} from './types';
import { FleetStatusOverview } from './components/AnimatedStatusBars';
import {
  AiHelpAssistant,
  type AssistantSuggestedIssue,
} from './components/AiHelpAssistant';
import { DepartmentsView } from './components/DepartmentsView';
import { DeviceDetailDrawer } from './components/DeviceDetailDrawer';
import { DeviceFormModal } from './components/DeviceFormModal';
import { DeviceRegistryTable } from './components/DeviceRegistryTable';
import { IssueModal } from './components/IssueModal';
import { IssuesView } from './components/IssuesView';
import { StaffHelpdeskView } from './components/StaffHelpdeskView';

const THEME_STORAGE_KEY = 'campusnode_theme';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [devices, setDevices] = useState<Device[]>([]);
  const [issues, setIssues] = useState<DeviceIssue[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const [activeSection, setActiveSection] = useState<ActiveNavSection>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [deviceModalOpen, setDeviceModalOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [issueTargetDeviceId, setIssueTargetDeviceId] = useState<
    string | undefined
  >(undefined);
  const [issuePrefill, setIssuePrefill] =
    useState<AssistantSuggestedIssue | null>(null);
  const [aiWidgetOpen, setAiWidgetOpen] = useState(false);
  const [queuedAiPrompt, setQueuedAiPrompt] = useState<string | null>(null);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage failures
    }
  }, [isDark]);

  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setDevices([]);
        setIssues([]);
        setDepartments([]);
        setLoadingData(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady || !uid) return;
    setLoadingData(true);

    const devicesPath = 'devices';
    const issuesPath = 'issues';
    const departmentsPath = 'departments';

    const devicesQuery = query(
      collection(db, devicesPath),
      where('ownerId', '==', uid),
      limit(200)
    );
    const issuesQuery = query(
      collection(db, issuesPath),
      where('ownerId', '==', uid),
      limit(200)
    );
    const departmentsQuery = query(
      collection(db, departmentsPath),
      where('ownerId', '==', uid),
      limit(200)
    );

    let devicesLoaded = false;
    let issuesLoaded = false;
    let departmentsLoaded = false;

    const markLoaded = () => {
      if (devicesLoaded && issuesLoaded && departmentsLoaded) {
        setLoadingData(false);
      }
    };

    const unsubDevices = onSnapshot(
      devicesQuery,
      (snapshot) => {
        const list: Device[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || ''),
            name: String(data.name || ''),
            category: (data.category || 'pc') as DeviceCategory,
            department: String(data.department || ''),
            location: String(data.location || ''),
            ipAddress: String(data.ipAddress || ''),
            macAddress: String(data.macAddress || ''),
            powerStatus: data.powerStatus === 'off' ? 'off' : 'on',
            internetStatus:
              data.internetStatus === 'disconnected'
                ? 'disconnected'
                : 'connected',
            notes: String(data.notes || ''),
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          };
        });
        list.sort((a, b) => a.name.localeCompare(b.name));
        setDevices(list);
        devicesLoaded = true;
        markLoaded();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, devicesPath);
      }
    );

    const unsubIssues = onSnapshot(
      issuesQuery,
      (snapshot) => {
        const list: DeviceIssue[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || ''),
            deviceId: String(data.deviceId || ''),
            deviceName: String(data.deviceName || ''),
            title: String(data.title || ''),
            description: String(data.description || ''),
            severity: data.severity || 'medium',
            status: data.status || 'open',
            reportedBy: String(data.reportedBy || ''),
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          };
        });
        list.sort((a, b) => {
          const ta = a.updatedAt?.toMillis() ?? 0;
          const tb = b.updatedAt?.toMillis() ?? 0;
          return tb - ta;
        });
        setIssues(list);
        issuesLoaded = true;
        markLoaded();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, issuesPath);
      }
    );

    const unsubDepartments = onSnapshot(
      departmentsQuery,
      (snapshot) => {
        const list: Department[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId || ''),
            name: String(data.name || ''),
            headName: String(data.headName || ''),
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          };
        });
        list.sort((a, b) => a.name.localeCompare(b.name));
        setDepartments(list);
        departmentsLoaded = true;
        markLoaded();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, departmentsPath);
      }
    );

    return () => {
      unsubDevices();
      unsubIssues();
      unsubDepartments();
    };
  }, [authReady, uid]);

  async function handleSignIn() {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Could not complete Google sign-in.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    setSelectedDeviceId(null);
    await signOut(auth);
  }

  async function ensureDepartmentExists(deptName: string) {
    if (!uid || !deptName.trim()) return;
    const normalized = deptName.trim().toLowerCase();
    const exists = departments.some(
      (d) => d.name.trim().toLowerCase() === normalized
    );
    if (exists) return;

    const newDeptRef = doc(collection(db, 'departments'));
    try {
      await setDoc(newDeptRef, {
        ownerId: uid,
        name: deptName.trim(),
        headName: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `departments/${newDeptRef.id}`
      );
    }
  }

  async function handleSaveDepartment(
    values: DepartmentFormValues,
    existingId?: string
  ) {
    if (!uid) return;
    if (existingId) {
      const path = `departments/${existingId}`;
      const prevDept = departments.find((d) => d.id === existingId);
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'departments', existingId), {
          name: values.name,
          headName: values.headName,
          updatedAt: serverTimestamp(),
        });
        if (prevDept && prevDept.name !== values.name) {
          const matchingDevices = devices.filter(
            (d) =>
              d.department.trim().toLowerCase() ===
              prevDept.name.trim().toLowerCase()
          );
          for (const dev of matchingDevices) {
            batch.update(doc(db, 'devices', dev.id), {
              department: values.name,
              updatedAt: serverTimestamp(),
            });
          }
        }
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    } else {
      const newRef = doc(collection(db, 'departments'));
      const path = `departments/${newRef.id}`;
      try {
        await setDoc(newRef, {
          ownerId: uid,
          name: values.name,
          headName: values.headName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    }
  }

  async function handleDeleteDepartment(dept: Department) {
    if (!uid) return;
    const path = `departments/${dept.id}`;
    try {
      await deleteDoc(doc(db, 'departments', dept.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  async function handleSaveDevice(values: DeviceFormValues, existingId?: string) {
    if (!uid) return;
    setActionError(null);

    if (values.department.trim()) {
      await ensureDepartmentExists(values.department);
    }

    if (existingId) {
      const path = `devices/${existingId}`;
      try {
        await updateDoc(doc(db, 'devices', existingId), {
          name: values.name,
          category: values.category,
          department: values.department,
          location: values.location,
          ipAddress: values.ipAddress,
          macAddress: values.macAddress,
          powerStatus: values.powerStatus,
          internetStatus: values.internetStatus,
          notes: values.notes,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    } else {
      const newRef = doc(collection(db, 'devices'));
      const path = `devices/${newRef.id}`;
      try {
        await setDoc(newRef, {
          ownerId: uid,
          name: values.name,
          category: values.category,
          department: values.department,
          location: values.location,
          ipAddress: values.ipAddress,
          macAddress: values.macAddress,
          powerStatus: values.powerStatus,
          internetStatus: values.internetStatus,
          notes: values.notes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    }
  }

  async function handleTogglePower(device: Device) {
    if (!uid) return;
    const nextPower = device.powerStatus === 'on' ? 'off' : 'on';
    const path = `devices/${device.id}`;
    try {
      await updateDoc(doc(db, 'devices', device.id), {
        powerStatus: nextPower,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  async function handleToggleInternet(device: Device) {
    if (!uid) return;
    const nextInternet =
      device.internetStatus === 'connected' ? 'disconnected' : 'connected';
    const path = `devices/${device.id}`;
    try {
      await updateDoc(doc(db, 'devices', device.id), {
        internetStatus: nextInternet,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  async function handleDeleteDevice(device: Device) {
    if (!uid) return;
    const path = `devices/${device.id}`;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'devices', device.id));
      const linkedIssues = issues.filter((i) => i.deviceId === device.id);
      for (const issue of linkedIssues) {
        batch.delete(doc(db, 'issues', issue.id));
      }
      await batch.commit();
      if (selectedDeviceId === device.id) {
        setSelectedDeviceId(null);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  async function handleCreateIssue(values: IssueFormValues) {
    if (!uid) return;
    const targetDevice = devices.find((d) => d.id === values.deviceId);
    if (!targetDevice) {
      setActionError('Selected device could not be found.');
      return;
    }

    const newRef = doc(collection(db, 'issues'));
    const path = `issues/${newRef.id}`;
    try {
      await setDoc(newRef, {
        ownerId: uid,
        deviceId: targetDevice.id,
        deviceName: targetDevice.name,
        title: values.title,
        description: values.description,
        severity: values.severity,
        status: values.status,
        reportedBy: values.reportedBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  async function handleUpdateIssueStatus(
    issue: DeviceIssue,
    nextStatus: IssueStatus
  ) {
    if (!uid || issue.status === 'resolved') return;
    const path = `issues/${issue.id}`;
    try {
      await updateDoc(doc(db, 'issues', issue.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  async function handleDeleteIssue(issueId: string) {
    if (!uid) return;
    const path = `issues/${issueId}`;
    try {
      await deleteDoc(doc(db, 'issues', issueId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  async function handleSeedSampleData() {
    if (!uid || seeding) return;
    setSeeding(true);
    setActionError(null);
    try {
      const deviceBatch = writeBatch(db);
      const existingDeptNames = new Set(
        departments.map((d) => d.name.trim().toLowerCase())
      );

      for (const deptSeed of SAMPLE_DEPARTMENTS) {
        if (!existingDeptNames.has(deptSeed.name.toLowerCase())) {
          const deptRef = doc(collection(db, 'departments'));
          deviceBatch.set(deptRef, {
            ownerId: uid,
            name: deptSeed.name,
            headName: deptSeed.headName,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      const pendingIssues: {
        deviceId: string;
        deviceName: string;
        title: string;
        description: string;
        severity: 'low' | 'medium' | 'high' | 'critical';
        status: 'open' | 'in_progress' | 'resolved';
      }[] = [];

      for (const seed of SAMPLE_CAMPUS_DEVICES) {
        const devRef = doc(collection(db, 'devices'));
        deviceBatch.set(devRef, {
          ownerId: uid,
          name: seed.name,
          category: seed.category,
          department: seed.department,
          location: seed.location,
          ipAddress: seed.ipAddress,
          macAddress: seed.macAddress,
          powerStatus: seed.powerStatus,
          internetStatus: seed.internetStatus,
          notes: seed.notes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (seed.sampleIssue) {
          pendingIssues.push({
            deviceId: devRef.id,
            deviceName: seed.name,
            title: seed.sampleIssue.title,
            description: seed.sampleIssue.description,
            severity: seed.sampleIssue.severity,
            status: seed.sampleIssue.status,
          });
        }
      }

      // Commit devices first so Firestore create rules verify exists(/devices/deviceId)
      await deviceBatch.commit();

      if (pendingIssues.length > 0) {
        const issueBatch = writeBatch(db);
        const reporter = user?.displayName || 'IT Department';
        for (const item of pendingIssues) {
          const issRef = doc(collection(db, 'issues'));
          issueBatch.set(issRef, {
            ownerId: uid,
            deviceId: item.deviceId,
            deviceName: item.deviceName,
            title: item.title,
            description: item.description,
            severity: item.severity,
            status: item.status,
            reportedBy: reporter,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await issueBatch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'devices/sample-seed');
    } finally {
      setSeeding(false);
    }
  }

  const devicesWithOpenIssues = useMemo(() => {
    return new Set(
      issues.filter((i) => i.status !== 'resolved').map((i) => i.deviceId)
    );
  }, [issues]);

  const departmentOptions = useMemo(() => {
    const names = new Set<string>();
    for (const dept of departments) {
      if (dept.name.trim()) names.add(dept.name.trim());
    }
    for (const dev of devices) {
      if (dev.department.trim()) names.add(dev.department.trim());
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [departments, devices]);

  const categoryCounts = useMemo(() => {
    return {
      all: devices.length,
      pc: devices.filter((d) => d.category === 'pc').length,
      printer: devices.filter((d) => d.category === 'printer').length,
      cctv: devices.filter((d) => d.category === 'cctv').length,
      network: devices.filter(
        (d) => d.category === 'router' || d.category === 'switch'
      ).length,
      departments: departmentOptions.length,
      issues: issues.filter((i) => i.status !== 'resolved').length,
    };
  }, [devices, issues, departmentOptions.length]);

  const filteredDevices = useMemo(() => {
    return devices.filter((device) => {
      if (activeSection === 'pc' && device.category !== 'pc') return false;
      if (activeSection === 'printer' && device.category !== 'printer')
        return false;
      if (activeSection === 'cctv' && device.category !== 'cctv') return false;
      if (
        activeSection === 'network' &&
        device.category !== 'router' &&
        device.category !== 'switch'
      ) {
        return false;
      }

      if (departmentFilter === 'unassigned') {
        if (device.department.trim() !== '') return false;
      } else if (departmentFilter !== 'all') {
        if (
          device.department.trim().toLowerCase() !==
          departmentFilter.trim().toLowerCase()
        ) {
          return false;
        }
      }

      if (statusFilter === 'on' && device.powerStatus !== 'on') return false;
      if (statusFilter === 'off' && device.powerStatus !== 'off') return false;
      if (
        statusFilter === 'disconnected' &&
        device.internetStatus !== 'disconnected'
      ) {
        return false;
      }
      if (
        statusFilter === 'has_issues' &&
        !devicesWithOpenIssues.has(device.id)
      ) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = [
          device.name,
          device.ipAddress,
          device.macAddress,
          device.department,
          device.location,
          device.notes,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    devices,
    activeSection,
    departmentFilter,
    statusFilter,
    searchQuery,
    devicesWithOpenIssues,
  ]);

  const selectedDevice = useMemo(
    () => devices.find((d) => d.id === selectedDeviceId) || null,
    [devices, selectedDeviceId]
  );

  const defaultModalCategory: DeviceCategory =
    activeSection === 'pc' ||
    activeSection === 'printer' ||
    activeSection === 'cctv'
      ? activeSection
      : activeSection === 'network'
        ? 'router'
        : 'pc';

  const navItems: {
    id: ActiveNavSection;
    label: string;
    count?: number;
    icon: typeof LayoutGrid;
  }[] = [
    { id: 'all', label: 'All Devices', count: categoryCounts.all, icon: LayoutGrid },
    { id: 'helpdesk', label: 'Staff Helpdesk', icon: LifeBuoy },
    { id: 'pc', label: 'PCs & Labs', count: categoryCounts.pc, icon: Monitor },
    { id: 'printer', label: 'Printers', count: categoryCounts.printer, icon: Printer },
    { id: 'cctv', label: 'CCTV Cameras', count: categoryCounts.cctv, icon: Camera },
    {
      id: 'network',
      label: 'Routers & Switches',
      count: categoryCounts.network,
      icon: Router,
    },
    {
      id: 'departments',
      label: 'Departments',
      count: categoryCounts.departments,
      icon: Building2,
    },
    {
      id: 'issues',
      label: 'Issue Tracker',
      count: categoryCounts.issues,
      icon: AlertCircle,
    },
  ];

  const sectionLabel =
    navItems.find((item) => item.id === activeSection)?.label || 'All Devices';

  // Auth loading state
  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="text-sm text-slate-500 dark:text-slate-400 font-medium">
          Loading CampusNode IT...
        </div>
      </div>
    );
  }

  // Signed-out gate
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
        <header className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 font-display whitespace-nowrap shrink-0">
            <Stethoscope className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            MedCampus IT Help
          </span>
          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            aria-label="Toggle color theme"
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
                Medical College & Teaching Hospital IT Portal
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
                IT Helpdesk & Clinical Infrastructure Tracker
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Monitor lab PCs, OPD printers, ward CCTV cameras, routers, and
                switches across every medical department—and help faculty and
                hospital staff raise or troubleshoot IT issues with AI.
              </p>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg text-sm">
              <div className="px-4 py-3 flex items-center gap-3">
                <LifeBuoy className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                <span className="text-slate-700 dark:text-slate-300">
                  Staff IT Helpdesk for doctors, lab technicians, and faculty
                </span>
              </div>
              <div className="px-4 py-3 flex items-center gap-3">
                <BotMessageSquare className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                <span className="text-slate-700 dark:text-slate-300">
                  AI IT Assistant for quick troubleshooting and ticket drafting
                </span>
              </div>
              <div className="px-4 py-3 flex items-center gap-3">
                <Network className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                <span className="text-slate-700 dark:text-slate-300">
                  IP/MAC registry with live ON/OFF power & internet status bars
                </span>
              </div>
            </div>

            {authError && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleSignIn()}
              disabled={signingIn}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-50 rounded-lg transition-colors"
            >
              {signingIn ? 'Signing in...' : 'Sign in with Google'}
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="h-16 px-5 flex items-center border-b border-slate-200 dark:border-slate-800">
          <span className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 font-display whitespace-nowrap shrink-0">
            <Stethoscope className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            MedCampus IT Help
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="Device categories">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      item.id === 'issues' && item.count > 0
                        ? 'text-red-600 dark:text-red-400 font-semibold'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            <span>{isDark ? 'Dark Theme' : 'Light Theme'}</span>
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <div className="px-3 py-2 flex items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                {user.displayName || 'IT Admin'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              title="Sign Out"
              aria-label="Sign Out"
              className="p-1.5 rounded-md text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-slate-950/50 backdrop-blur-xs"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full border-r border-slate-200 dark:border-slate-800 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 font-display">
                <Stethoscope className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                MedCampus IT Help
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                      active
                        ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && (
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                <span>{isDark ? 'Dark Theme' : 'Light Theme'}</span>
                {isDark ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg"
              >
                <span>Sign Out ({user.email})</span>
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 dark:text-slate-500 hidden sm:inline">
                Medical College IT
              </span>
              <span
                className="text-slate-400 dark:text-slate-500 hidden sm:inline"
                aria-hidden="true"
              >
                /
              </span>
              <h1 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {sectionLabel}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingDevice(null);
              setDeviceModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Device
          </button>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">
          {actionError && (
            <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300 flex items-center justify-between gap-3">
              <span>{actionError}</span>
              <button
                type="button"
                onClick={() => setActionError(null)}
                className="text-xs font-medium underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Animated Status Bars Overview */}
          <FleetStatusOverview devices={devices} issues={issues} />

          {activeSection === 'helpdesk' ? (
            <StaffHelpdeskView
              departments={departments}
              devices={devices}
              defaultReporter={user.displayName || 'Medical College Staff'}
              onSubmitIssue={handleCreateIssue}
              onAskAiWithPrompt={(promptText) => {
                setQueuedAiPrompt(promptText);
                setAiWidgetOpen(true);
              }}
              onOpenAddDevice={() => {
                setEditingDevice(null);
                setDeviceModalOpen(true);
              }}
            />
          ) : activeSection === 'issues' ? (
            <IssuesView
              issues={issues}
              devices={devices}
              loading={loadingData}
              onOpenLogIssue={(deviceId) => {
                setIssueTargetDeviceId(deviceId);
                setIssuePrefill(null);
                setIssueModalOpen(true);
              }}
              onUpdateStatus={handleUpdateIssueStatus}
              onDeleteIssue={handleDeleteIssue}
              onSelectDeviceById={(deviceId) => {
                setSelectedDeviceId(deviceId);
              }}
            />
          ) : activeSection === 'departments' ? (
            <DepartmentsView
              departments={departments}
              devices={devices}
              issues={issues}
              loading={loadingData}
              onSaveDepartment={handleSaveDepartment}
              onDeleteDepartment={handleDeleteDepartment}
              onOpenDepartmentDevices={(deptName) => {
                setDepartmentFilter(deptName);
                setActiveSection('all');
              }}
            />
          ) : (
            <DeviceRegistryTable
              devices={filteredDevices}
              issues={issues}
              loading={loadingData}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              departmentFilter={departmentFilter}
              onDepartmentFilterChange={setDepartmentFilter}
              departmentOptions={departmentOptions}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              onSelectDevice={(dev) => setSelectedDeviceId(dev.id)}
              onTogglePower={handleTogglePower}
              onToggleInternet={handleToggleInternet}
              onEditDevice={(dev) => {
                setEditingDevice(dev);
                setDeviceModalOpen(true);
              }}
              onDeleteDevice={handleDeleteDevice}
              onOpenLogIssue={(deviceId) => {
                setIssueTargetDeviceId(deviceId);
                setIssuePrefill(null);
                setIssueModalOpen(true);
              }}
              onOpenAddDevice={() => {
                setEditingDevice(null);
                setDeviceModalOpen(true);
              }}
              onSeedSampleData={handleSeedSampleData}
              seeding={seeding}
              totalOwnedDevices={devices.length}
            />
          )}
        </main>
      </div>

      {/* Modals & Detail Drawer */}
      <DeviceFormModal
        isOpen={deviceModalOpen}
        editingDevice={editingDevice}
        defaultCategory={defaultModalCategory}
        departments={departments}
        defaultDepartment={
          departmentFilter !== 'all' && departmentFilter !== 'unassigned'
            ? departmentFilter
            : ''
        }
        onClose={() => {
          setDeviceModalOpen(false);
          setEditingDevice(null);
        }}
        onSubmit={handleSaveDevice}
      />

      <IssueModal
        isOpen={issueModalOpen}
        devices={devices}
        preselectedDeviceId={issueTargetDeviceId}
        prefillData={issuePrefill}
        defaultReporter={user.displayName || 'Medical College Staff'}
        onClose={() => {
          setIssueModalOpen(false);
          setIssueTargetDeviceId(undefined);
          setIssuePrefill(null);
        }}
        onSubmit={handleCreateIssue}
      />

      <DeviceDetailDrawer
        device={selectedDevice}
        issues={issues}
        onClose={() => setSelectedDeviceId(null)}
        onEditDevice={(dev) => {
          setEditingDevice(dev);
          setDeviceModalOpen(true);
        }}
        onDeleteDevice={handleDeleteDevice}
        onTogglePower={handleTogglePower}
        onToggleInternet={handleToggleInternet}
        onOpenLogIssue={(deviceId) => {
          setIssueTargetDeviceId(deviceId);
          setIssueModalOpen(true);
        }}
        onUpdateIssueStatus={handleUpdateIssueStatus}
        onDeleteIssue={handleDeleteIssue}
      />

      {/* Bottom-Right Animated Wiggle AI IT Assistant Widget */}
      <AiHelpAssistant
        isOpen={aiWidgetOpen}
        onToggleOpen={() => setAiWidgetOpen((prev) => !prev)}
        onClose={() => setAiWidgetOpen(false)}
        devices={devices}
        issues={issues}
        departments={departments}
        queuedPrompt={queuedAiPrompt}
        onConsumeQueuedPrompt={() => setQueuedAiPrompt(null)}
        onCreateTicketFromAi={(suggestion) => {
          setIssueTargetDeviceId(undefined);
          setIssuePrefill(suggestion);
          setIssueModalOpen(true);
        }}
      />
    </div>
  );
}
