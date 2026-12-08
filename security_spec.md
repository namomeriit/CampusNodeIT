# Security Specification (Payload-First TDD)

## 1. Data Invariants
1. **Strict Ownership**: Every document in `devices` and `issues` is owned by `ownerId == request.auth.uid`. Cross-tenant reads, lists, updates, and deletes are forbidden.
2. **Verified Identity**: All mutations require `request.auth != null && request.auth.token.email_verified == true`.
3. **Referential Integrity**: An `issue` cannot be created unless `deviceId` references an existing document in `/devices/{deviceId}` owned by `request.auth.uid`.
4. **Immutable Anchors & Temporal Integrity**: `ownerId`, `createdAt`, and `issues.deviceId` cannot be changed after creation. `createdAt` and `updatedAt` must equal `request.time`.
5. **Strict Schema & Size Bounds**: Every string field is bounded by `minLength`/`maxLength` matching `firebase-blueprint.json`, IPv4 and MAC formats are validated by regex, and shadow fields are blocked via `hasOnly`.
6. **Terminal State Locking**: Once an issue reaches `status == 'resolved'`, subsequent updates to that issue document are rejected.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Device Create**: `auth = null`, valid device payload -> `PERMISSION_DENIED`.
2. **Identity Spoofing on Device Create**: `ownerId = 'other-uid'` while signed in as `uid-1` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection**: Valid device create payload + `{ isAdmin: true }` -> `PERMISSION_DENIED`.
4. **Path ID Poisoning**: Document ID `'bad id with spaces/slash'` or 200-char ID -> `PERMISSION_DENIED`.
5. **Invalid IPv4 / MAC Injection**: `ipAddress = '999.999.1.1'` or `macAddress = 'not-a-mac'` -> `PERMISSION_DENIED`.
6. **Client-Spoofed Timestamp**: `createdAt = new Date(0)` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
7. **Unverified Email Mutation**: `email_verified = false` attempting device write -> `PERMISSION_DENIED`.
8. **Blanket List Query Scraping**: Listing `/devices` without `where('ownerId', '==', uid)` -> `PERMISSION_DENIED`.
9. **Orphaned / Cross-Tenant Issue Create**: Creating an issue with `deviceId` pointing to a non-existent or another user's device -> `PERMISSION_DENIED`.
10. **Immutable Field Tampering on Update**: Attempting to change `ownerId`, `createdAt`, or `issues.deviceId` during update -> `PERMISSION_DENIED`.
11. **Terminal State Bypass**: Updating an issue whose `existing().status == 'resolved'` -> `PERMISSION_DENIED`.
12. **Resource Exhaustion (1MB Notes)**: Updating `notes` with a 2,000-character string exceeding `maxLength: 500` -> `PERMISSION_DENIED`.
