/**
 * Payload-First Security TDD Spec for PulseRate MSME Firestore Rules.
 * Verifies the "Dirty Dozen" adversarial payloads are rejected by firestore.rules.
 */

export interface AdversarialCase {
  id: number;
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on Workspace',
    collection: '/workspaces/attacker',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'attacker', businessName: 'Test', isAdmin: true },
  },
  {
    id: 2,
    name: 'Identity Spoofing on Review',
    collection: '/reviews/rev_spoof',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'victim_uid', customerName: 'Fake', rating: 5 },
  },
  {
    id: 3,
    name: 'Unverified Email Write',
    collection: '/customers/cust_unverified',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'attacker', name: 'Alice', email_verified: false },
  },
  {
    id: 4,
    name: 'Cross-Tenant PII Read',
    collection: '/customers/victim_cust',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payload: {},
  },
  {
    id: 5,
    name: 'Unscoped Collection List Scraping',
    collection: '/reviews',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: {},
  },
  {
    id: 6,
    name: 'ID Poisoning with Oversized Invalid ID',
    collection: '/reviews/' + 'x'.repeat(200) + '$bad',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'attacker', rating: 4 },
  },
  {
    id: 7,
    name: 'Backdated Timestamp Forgery',
    collection: '/reviews/rev_time',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'attacker', createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 8,
    name: 'Immutable OwnerId Tampering',
    collection: '/customers/cust_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'another_user' },
  },
  {
    id: 9,
    name: 'Terminal Resolved Escalation Re-Open',
    collection: '/escalations/esc_resolved',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'open' },
  },
  {
    id: 10,
    name: 'Immutable Billing Log Tampering',
    collection: '/billingLogs/log_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { amountInr: 0 },
  },
  {
    id: 11,
    name: 'Value Poisoning Rating Out of Range',
    collection: '/reviews/rev_oob',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { ownerId: 'attacker', rating: 99 },
  },
  {
    id: 12,
    name: 'Reminder Counter Overflow Beyond 3',
    collection: '/customers/cust_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { reminderCount: 10 },
  },
];
