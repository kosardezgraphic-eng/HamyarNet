# Security Specification: Firestore ABAC and Zero-Trust Design

## Data Invariants
1. **User Identity Invariant**: A user's profile document under `/users/{userId}` can only be created or modified by the user who authenticated with that specific `userId`. No user can set or alter their role to `admin` or escalate privileges.
2. **Resource Ownership Invariant**: Tasks, Events, Contacts, Bookmarks, and Notes must have an `ownerId` field that strictly matches the authenticated user's `uid`. No user can read, create, update, or delete another user's personal resources.
3. **Forum Integrity Invariant**: Any signed-in user can create a forum post, and their author name must match their displayName or actual user record. Only the author of the post can update or delete the post's contents. Any user can increment the like count or view count via specific transaction rules.

---

## The "Dirty Dozen" Payloads

1. **Self-Escalation**: User `user123` attempts to set their own role to `admin` during registration.
2. **Identity Spoofing**: User `user123` attempts to create a Task with `ownerId` set to `victim_user`.
3. **Cross-Tenant Read**: User `user123` attempts to retrieve another user's private Contact details.
4. **Junk ID Poisoning**: An attacker attempts to create a Note with an ID string that is 2KB in size filled with wild/garbage characters.
5. **Immutability Breach**: An authenticated user attempts to update the `ownerId` of an existing Task to a different user ID.
6. **No-Verify Write**: A user attempts to write to the database when their auth token has `email_verified` as `false`.
7. **Bypass Schema Validation**: An attacker attempts to create a Task with custom un-whitelisted fields (e.g. `hackState: true`) or incorrect data types.
8. **Malicious Content Inject**: An attacker attempts to insert a 2MB long description string into a Contact's notes to trigger memory or payment overheads.
9. **Illegal State Shortcut**: A user tries to transition a Task's status directly to finished without updating standard fields.
10. **Hijack Forum Post**: User `user123` attempts to modify the text of a forum post authored by `user789`.
11. **Client-Query Scraping**: An unauthorized user tries to list all documents under `/users` or other private collections without a query filter matching their user ID.
12. **Negative Balance / Type Poisoning**: An attacker attempts to write gold price rates or service values with negative numbers or non-numeric values.

---

## Test Cases for Rules Verification

All "Dirty Dozen" payloads must be securely rejected with `PERMISSION_DENIED` by the Zero-Trust rules.
