# Security Specification — A/L Paper Tracker

## 1. Data Invariants
1. **Strict Per-User Isolation**: Every document in `/users/{userId}` and `/users/{userId}/papers/{paperId}` is strictly owned by `userId`, and only requests where `request.auth != null && request.auth.uid == userId` may read, list, create, update, or delete.
2. **No Cross-User Reads or Listing**: No user may read or list another user's `/users/{otherUid}` document (PII such as `email`, `school`) or `/users/{otherUid}/papers` subcollection.
3. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` cannot be modified after creation. `id` on a paper must always equal the path wildcard `paperId` and remain immutable.
4. **Master Gate Parent Existence**: Creating a paper under `/users/{userId}/papers/{paperId}` requires `userId == request.auth.uid` and `incoming().ownerId == request.auth.uid`. For updates/deletes, both path ownership and `existing().ownerId == request.auth.uid` are enforced.
5. **Temporal Integrity**: `createdAt` must equal `request.time` on `create`, and `updatedAt` must equal `request.time` on both `create` and `update`.
6. **Strict Schema & Bounds**: Unknown/shadow keys are rejected on `create` via `hasAll` + `hasOnly` and on `update` via `affectedKeys().hasOnly(...)`. Every string has a strict `.size()` limit, and every score/target/threshold number is bounded (`0..100` or `1..100`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated read**: `GET /users/uidA` with `auth: null`.
2. **Cross-user profile read (PII leak)**: `GET /users/uidA` with `auth.uid: uidB`.
3. **Cross-user papers list**: `LIST /users/uidA/papers` with `auth.uid: uidB`.
4. **Owner spoofing on create**: `CREATE /users/uidA/papers/p1` with `auth.uid: uidA` and `ownerId: "uidB"`.
5. **Path poisoning ID**: `CREATE /users/uidA/papers/bad$id!...` (>128 chars or invalid chars).
6. **Shadow field on user create**: `CREATE /users/uidA` with extra field `isAdmin: true`.
7. **Shadow field on paper update**: `UPDATE /users/uidA/papers/p1` with extra field `verified: true`.
8. **Invalid score range (value poisoning)**: `CREATE /users/uidA/papers/p1` with `totalPercent: 250`.
9. **Oversized notes string (DoS/wallet)**: `CREATE /users/uidA/papers/p1` with `notes` length > 1500.
10. **Immutable ownerId hijack on update**: `UPDATE /users/uidA/papers/p1` changing `ownerId` from `"uidA"` to `"uidB"`.
11. **Client timestamp forgery**: `CREATE /users/uidA/papers/p1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
12. **Invalid grade thresholds order**: `UPDATE /users/uidA` with `thresholds: { A: 50, B: 70, C: 55, S: 35 }`.

## 3. Red Team Audit Summary
- **Identity Spoofing**: Closed via `request.auth.uid == userId && data.ownerId == request.auth.uid` on both create and update, plus immutability of `ownerId`.
- **PII Isolation**: Closed because `/users/{userId}` only allows `get` when `isOwner(userId)`; blanket `isSignedIn()` reads and `list` on `/users` are denied.
- **Query Trust**: Closed because `/users/{userId}/papers` enforces `isOwner(userId)` AND `resource.data.ownerId == request.auth.uid` on `allow list`.
- **Shadow Update / Value Poisoning**: Closed via `isValidUserAccount` / `isValidPaperEntry` wrapping every `create` and `update`, paired with `affectedKeys().hasOnly(...)` allowlists.
- **Email Spoofing**: Closed because no rule trusts `request.auth.token.email` for authorization; all access is strictly bound to verified `request.auth.uid`.
