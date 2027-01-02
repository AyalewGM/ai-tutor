# Security Specification — Mihur Question Bank Firestore Rules

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`private/account`, `skillProgress`, `attempts`, `drillBests`, `customQuestions`, `linkedLearners`) belongs strictly to `userId` and is readable/writable ONLY by `request.auth.uid == userId` (with `email_verified == true` for writes).
2. PII (`email`) is strictly isolated in `/users/{userId}/private/account` and never placed on `/users/{userId}` or `/sharedSnapshots/{shareCode}`.
3. Every `ownerId` and `createdAt` field is immutable after creation (`createdAt == request.time` on create; `ownerId == existing().ownerId` and `createdAt == existing().createdAt` on update).
4. Attempts under `/users/{userId}/attempts/{attemptId}` are append-only (immutable: `allow update: if false`).
5. `/sharedSnapshots/{shareCode}` holds NO PII, allows `get` by verified signed-in users who know the exact unguessable `shareCode` (>= 8 alphanumeric chars), strictly restricts `list` to `resource.data.ownerId == request.auth.uid`, and restricts `create`/`update`/`delete` to the owner.
6. Every array (`troubleSkills`) is strictly size-bounded (`<= 5`) with element type checks on index 0 when non-empty.
7. Every string field carries an explicit `.size()` bound.
8. Every document ID path variable is validated via `isValidId()`.

## 2. "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Identity Spoofing on Profile Create**: `{ "ownerId": "victim_uid", "displayName": "Attacker", "daysStreak": 0, "totalTimeSeconds": 0, "createdAt": "<SERVER_TIME>", "updatedAt": "<SERVER_TIME>" }` written to `/users/attacker_uid`.
2. **Shadow / Ghost Field Injection**: Profile create containing extra field `"isAdmin": true`.
3. **Unverified Email Write**: Valid profile write with `request.auth.token.email_verified == false`.
4. **Cross-User PII Read**: `GET /users/victim_uid/private/account` by `attacker_uid`.
5. **Cross-User Progress Write**: `SET /users/victim_uid/skillProgress/B.1` by `attacker_uid`.
6. **Attempt Tampering (Update)**: `UPDATE /users/user_uid/attempts/att1` changing `"correct": true`.
7. **Forged SmartScore Range**: `SET /users/user_uid/skillProgress/B.1` with `"smartScore": 999`.
8. **Client-Spoofed Timestamp**: `CREATE /users/user_uid/skillProgress/B.1` or `/users/user_uid` with `"createdAt": "2020-01-01T00:00:00Z"` instead of `request.time`.
9. **Resource Poisoning via Oversized Prompt**: `CREATE /users/user_uid/customQuestions/q1` with 2,000-character `prompt`.
10. **ID Poisoning**: `CREATE /users/user_uid/customQuestions/` with 200-character or invalid punctuation ID.
11. **Shared Snapshot Enumeration (`LIST` Scraping)**: `LIST /sharedSnapshots` without `where('ownerId', '==', request.auth.uid)`.
12. **Unbounded Array in Shared Snapshot**: `CREATE /sharedSnapshots/ABCD1234EF` with `troubleSkills` containing 20 entries.

## 3. Master Source of Truth
- Personal learner data: `/users/{userId}` subtree (owner = `userId`).
- Parent/Teacher read-only sharing: `/sharedSnapshots/{shareCode}` (owner = `resource.data.ownerId`, revocable immediately on delete).
