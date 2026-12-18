# Shaqadoon Security Specification

## 1. Data Invariants
1. **Single-Gmail Admin Access Control**: Administrative operations (creating, editing, or deleting `/jobs/{jobId}`, `/jobMedia/{jobId}`, `/meta/{docId}`, and listing/updating/deleting all `/applications/{applicationId}` in Diwaanka) are strictly restricted to the verified single admin Gmail (`request.auth.token.email_verified == true && request.auth.token.email == 'maxamednuurxaaji31@gmail.com'`).
2. **PII Isolation on Diwaanka (`/applications`)**: Applicant PII (`fullName`, `phone`, `whatsapp`, `email`, `applicantLocation`, `coverNote`) can NEVER be read or listed by public visitors or non-admin users (`allow get, list` restricted strictly to `isAdmin()` or an authenticated submitter reading their own record).
3. **Write-Only Safe Application Submission**: Job seekers can submit an application (`allow create`) with strict field validation (`hasAll`, `hasOnly`, string bounds, `status == 'La helay'`, server timestamps), setting `ownerId` to `request.auth.uid` when signed in or `'public'` when submitting as a guest.
4. **Safe Media & URL Validation**: Job images in `/jobs/{jobId}` must match `^(/src/assets/images/|https://|media:).+$` (blocking `javascript:` and `data:` schemes). Uploaded image blobs in `/jobMedia/{jobId}` allow only raster MIME types (`image/jpeg`, `image/webp`, `image/png`) capped under `220000` chars.
5. **Key Whitelisting & Temporal Integrity**: All writes enforce strict `keys().hasAll(...)` / `keys().hasOnly(...)` / `affectedKeys().hasOnly(...)` checks and `request.time` server timestamps.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Non-admin read of Diwaanka**: Unauthenticated or non-admin `list` or `get` on `/applications`.
2. **Unverified admin email spoof**: Account with `email == 'maxamednuurxaaji31@gmail.com'` and `email_verified == false` attempting admin write/read.
3. **Unauthorized job creation/edit/delete**: Non-admin attempting `create`, `update`, or `delete` on `/jobs/{jobId}`.
4. **XSS imageUrl injection**: Admin or attacker setting `imageUrl: 'javascript:alert(1)'` or `'data:text/html,...'` on `/jobs/{jobId}`.
5. **SVG/HTML upload in `jobMedia`**: Attempting to set `mimeType: 'image/svg+xml'` in `/jobMedia/{jobId}`.
6. **Oversized media blob**: Attempting to write `base64Data` > `220000` chars in `/jobMedia/{jobId}`.
7. **Owner spoofing on application create**: Unauthenticated caller passing `ownerId: 'some_other_uid'` instead of `'public'`.
8. **Status shortcutting on application create**: Applicant submitting with `status: 'Wareysi'` instead of `'La helay'`.
9. **Applicant tampering with submitted record**: Applicant trying to `update` or `delete` another applicant's `/applications/{id}`.
10. **Shadow field injection**: Writing `{ ..., isAdmin: true }` on `/users/{uid}`, `/jobs/{jobId}`, or `/applications/{id}`.
11. **ID poisoning**: Document ID failing `^[a-zA-Z0-9_-]+$` or exceeding 128 chars.
12. **Timestamp forgery**: Supplying client timestamp instead of `serverTimestamp()` for `createdAt` or `updatedAt`.
