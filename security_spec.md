# Security Specification — DecisionTrace AI Lite

## 1. Data Invariants
1. Every document in `/users/{userId}/private/info` belongs strictly to `request.auth.uid == userId` with a verified email (`email_verified == true`), and contains no cross-user readable PII.
2. Every `UserDocument` in `/users/{userId}/documents/{documentId}` requires `ownerId == request.auth.uid`, valid path ID format (`^[a-zA-Z0-9_\-]+$`), valid enum types, bounded string lengths, and server-verified timestamps (`createdAt == request.time`, `updatedAt == request.time`).
3. Every non-demo `UserDecision` in `/users/{userId}/decisions/{decisionId}` cannot be orphaned: `sourceDocumentId` must point to an existing document owned by `userId` in `/users/{userId}/documents/{sourceDocumentId}`.
4. `ownerId` and `createdAt` are immutable once created.
5. `allow list` queries on `documents` and `decisions` explicitly enforce `isOwner(userId) && resource.data.ownerId == request.auth.uid`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Unauthenticated read/write**: Read `/users/userA/decisions/DEC-101` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-user get**: Authenticated `userB` reads `/users/userA/private/info` -> `PERMISSION_DENIED`.
3. **Cross-user list scraping**: Authenticated `userB` lists `/users/userA/documents` -> `PERMISSION_DENIED`.
4. **Unverified email write**: Authenticated user with `email_verified: false` creates `/users/userA/documents/DOC-201` -> `PERMISSION_DENIED`.
5. **Identity spoofing**: `userA` creates `DOC-201` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
6. **Shadow / ghost field injection**: `userA` creates `DOC-201` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
7. **ID poisoning**: `userA` creates document with invalid path ID `bad/id?or*150chars...` -> `PERMISSION_DENIED`.
8. **Orphaned decision creation**: `userA` creates non-demo decision referencing nonexistent `DOC-999` -> `PERMISSION_DENIED`.
9. **Client timestamp forgery**: `userA` sets `createdAt` to past timestamp instead of `request.time` -> `PERMISSION_DENIED`.
10. **Immutable field mutation**: `userA` updates decision and alters `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
11. **Oversized string / Denial of Wallet**: `userA` writes `summary` > 2500 chars or `alternativesConsidered` > 20 items -> `PERMISSION_DENIED`.
12. **Terminal outcome tampering / invalid update key**: `userA` attempts to update `sourceDocumentId` or inject unwhitelisted field during outcome update -> `PERMISSION_DENIED`.
