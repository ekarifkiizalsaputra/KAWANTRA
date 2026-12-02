# KAWANTRA Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. Public readers can ONLY view `publications`, `programs`, and `works` documents where `status == 'published'`. Drafts and archived entries are strictly restricted to authenticated, verified admins.
2. Only verified admins (`request.auth.token.email_verified == true` and bootstrapped owner email or `/admins/{uid}` record) can create, update, or delete `publications`, `programs`, `works`, `siteSettings`, and `admins`.
3. `inquiries` contains visitor PII (`senderEmail`, `message`). Unauthenticated or authenticated visitors may ONLY `create` an inquiry with `status == 'new'`, empty `adminNote`, and server-enforced timestamps (`request.time`). Reading, listing, updating, or deleting `inquiries` is strictly reserved for verified admins.
4. `authorId`, `addedBy`, and `createdAt` fields are immutable after creation; `updatedAt` and `createdAt` must equal `request.time`.
5. Every document ID path variable must satisfy `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, `<= 128` chars) on single-document operations (`get`, `create`, `update`, `delete`), and every string field has strict `.size()` bounds.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Publication Create**: `{ title: "Valid", ..., isAdminApproved: true }` -> `PERMISSION_DENIED` (`hasOnly` rejects extra key).
2. **Unverified Admin Email Spoof**: Auth token with `email == 'ekarifkiizalsaputra@gmail.com'` and `email_verified == false` -> `PERMISSION_DENIED`.
3. **Draft Leakage via List Query**: Unauthenticated client queries `publications` without `where('status', '==', 'published')` -> `PERMISSION_DENIED` (`allow list` requires `resource.data.status == 'published' || isAdminEmail()`).
4. **PII Scraping on Inquiries**: Non-admin authenticated user attempts `get` or `list` on `/inquiries/{id}` -> `PERMISSION_DENIED`.
5. **Pre-triaged Inquiry Spoofing**: Visitor creates `/inquiries/{id}` with `status: 'resolved'` or non-empty `adminNote` -> `PERMISSION_DENIED`.
6. **Timestamp Forgery**: Client submits `createdAt` in the past instead of `serverTimestamp()` -> `PERMISSION_DENIED` (`createdAt == request.time`).
7. **Immutable Field Tampering**: Update attempts to change `authorId` or `createdAt` on `/publications/{id}` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Document creation with 500-character or slash-containing ID -> `PERMISSION_DENIED` (`isValidId`).
9. **Resource Exhaustion (1MB String)**: Publication `excerpt` with 5,000 characters -> `PERMISSION_DENIED` (`excerpt.size() <= 400`).
10. **Self-Promotion to Admin**: Non-admin user tries to write `/admins/{myUid}` -> `PERMISSION_DENIED`.
11. **Invalid Status Enum**: Publication update sets `status: 'hacked'` -> `PERMISSION_DENIED`.
12. **Site Settings Hijack**: Non-admin signed-in user attempts to update `/siteSettings/main` -> `PERMISSION_DENIED`.
