# Security Specification & Payload-First TDD (`PulseRate MSME`)

## 1. Data Invariants
1. **Strict Ownership**: Every document in `workspaces`, `publicProfiles`, `reviews`, `customers`, `escalations`, `appointments`, `crmIntegrations`, and `billingLogs` must have `ownerId == request.auth.uid` on creation and immutable `ownerId` on update.
2. **Verified Email Requirement**: Every authenticated write requires `request.auth.token.email_verified == true`.
3. **PII Isolation (Split Collection)**: `workspaces`, `customers`, `escalations`, and `billingLogs` contain emails/phones and are strictly readable only by `ownerId == request.auth.uid` or verified bootstrapped admin (`sudhakar.ramamoorthy@gmail.com`). Only `/publicProfiles/{workspaceId}` exposes non-PII business branding.
4. **Terminal State Locking**: Once an `escalation` reaches `status: 'resolved'`, or an `appointment` reaches `status: 'completed'` / `'cancelled'`, non-admin clients cannot mutate it further. `billingLogs` are strictly append-only (no update/delete).
5. **Temporal Integrity**: `createdAt` must equal `request.time` on creation and remain immutable; `updatedAt` must equal `request.time` on updates.
6. **Boundary & Type Safety**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), all strings enforce explicit `.size()` caps, ratings stay in `[1, 5]`, reminder counters stay in `[0, 3]`, and subscription prices match allowed tiers (`500` or `2000`).

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Shadow Field Injection on Workspace**: Create `/workspaces/{uid}` with extra field `isAdmin: true`.
2. **Identity Spoofing on Review**: Create `/reviews/rev1` with `ownerId: "victim_uid"` while authenticated as `"attacker_uid"`.
3. **Unverified Email Bypass**: Write to `/customers/cust1` with `email_verified: false`.
4. **PII Cross-Tenant Read**: `get` `/customers/victim_cust` as another signed-in user.
5. **Client-Delegated List Scraping**: `list` `/reviews` without matching `ownerId == request.auth.uid`.
6. **ID Poisoning / Denial of Wallet**: Create `/reviews/` with a 200-char ID containing invalid symbols `../$$`.
7. **Timestamp Forgery**: Create `/reviews/rev2` with backdated `createdAt` not equal to `request.time`.
8. **Immutable Owner Tampering**: Update `/customers/cust1` attempting to change `ownerId`.
9. **Terminal Escalation Re-Open**: Non-admin update on `/escalations/esc1` where existing `status == 'resolved'`.
10. **Billing Log Mutation**: Attempt `update` or `delete` on `/billingLogs/log1`.
11. **Value Poisoning on Rating**: Create `/reviews/rev3` with `rating: 99` or `comment` > 1500 chars.
12. **Reminder Overflow**: Update `/customers/cust1` setting `reminderCount: 10` (violating max 3 attempts rule).
