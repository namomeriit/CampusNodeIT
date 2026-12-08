/**
 * Payload-First Security Rules Verification Suite (Dirty Dozen)
 * Run against a local Firestore Emulator when testing rules with @firebase/rules-unit-testing.
 */

export const dirtyDozenPayloads = [
  {
    name: '1. Unauthenticated Device Create',
    auth: null,
    path: 'devices/dev-01',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Identity Spoofing on Device Create',
    auth: { uid: 'tech-a', email_verified: true },
    path: 'devices/dev-02',
    operation: 'create',
    data: { ownerId: 'tech-b', name: 'Lab-PC-01' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Shadow Field Injection',
    auth: { uid: 'tech-a', email_verified: true },
    path: 'devices/dev-03',
    operation: 'create',
    data: { ownerId: 'tech-a', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Path ID Poisoning',
    auth: { uid: 'tech-a', email_verified: true },
    path: 'devices/invalid id with spaces',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Invalid IPv4 or MAC Address',
    auth: { uid: 'tech-a', email_verified: true },
    path: 'devices/dev-05',
    operation: 'create',
    data: { ipAddress: '999.999.0.1', macAddress: 'INVALID-MAC' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Client-Spoofed Timestamp',
    auth: { uid: 'tech-a', email_verified: true },
    path: 'devices/dev-06',
    operation: 'create',
    data: { createdAt: '1970-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Unverified Email Mutation',
    auth: { uid: 'tech-a', email_verified: false },
    path: 'devices/dev-07',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Blanket List Query Scraping',
    auth: { uid: 'tech-b', email_verified: true },
    path: 'devices',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Orphaned / Cross-Tenant Issue Create',
    auth: { uid: 'tech-a', email_verified: true },
    path: 'issues/iss-09',
    operation: 'create',
    data: { ownerId: 'tech-a', deviceId: 'nonexistent-device' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Immutable Field Tampering on Update',
    auth: { uid: 'tech-a', email_verified: true },
    path: 'issues/iss-10',
    operation: 'update',
    data: { deviceId: 'other-device' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Terminal State Bypass on Resolved Issue',
    auth: { uid: 'tech-a', email_verified: true },
    path: 'issues/iss-resolved',
    operation: 'update',
    data: { status: 'open' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Resource Exhaustion (Oversized Notes)',
    auth: { uid: 'tech-a', email_verified: true },
    path: 'devices/dev-12',
    operation: 'update',
    data: { notes: 'x'.repeat(2000) },
    expected: 'PERMISSION_DENIED',
  },
];
