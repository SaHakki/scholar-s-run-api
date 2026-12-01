# Development journey: [your game title] API

Student: Paul Harren Raquid · Section: 3-1 · Group: 3

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens
- Dates worked: Nov 25 to Dec 1, 2026 · Time spent: 15 hours
- Goal: To establish the authentication foundation of Scholar's Run by preparing the project for secure account registration, login, and token-based access.
- What I built: Added database migrations for created_at, password_hash, and support for the ADMIN role. Added a demo-password seeder that stores hashed passwords for existing demo accounts. Implemented POST /auth/register, POST /auth/login, and GET /auth/me. Implemented password hashing and verification using bcrypt. Implemented JWT generation and token-based authentication using Authorization: Bearer. Added account management endpoints: GET /users and PATCH /users/:id/role, protected by ADMIN authorization. Added authentication validators, services, controllers, routes, and user JSON serialization that excludes password hashes. Updated the Postman collection to use login tokens instead of the old X-Demo-User header.
- Evidence: [PR #4 — Authentication and role-based access control](https://github.com/SaHakki/scholar-s-run-api/pull/4) · `2fd579d` (Weeks 12–18 kit setup) · `48a0664` (authentication implementation)
- Problem I hit: After installing the Weeks 12–18 kit, the old Week 11 requests using X-Demo-User started returning 401 because authentication now required a valid login token. I also encountered a mismatch between the Postman collection I had successfully tested and the exported collection stored in the repository.
- How I solved it: I implemented registration and login, generated JWTs, and updated protected requests to send Authorization: Bearer {{hostToken}}. I also exported the correct, successfully tested Postman collection to the repository. After running the collection again, it contained 63 requests and passed all 82 tests with zero failures.
- Decision I made and why: New registrations always receive the PLAYER role, even if the request body asks for ADMIN. This prevents users from granting themselves administrative privileges. Passwords must be 8–72 characters, and only their bcrypt hashes are stored. Login returns the same 401 INVALID_CREDENTIALS response for an unknown school ID and an incorrect password to prevent account enumeration.
- Changes to my design set: Added password_hash and created_at to the users table and allowed ADMIN as a supported user role. Added authentication and account-management endpoints to the API design.
- What I would explain to a classmate: Authentication and authorization are different. Authentication establishes who the user is, while authorization determines what that user is allowed to do. JWTs allow the API to identify authenticated users across requests, while role-based access control prevents users from accessing endpoints they are not authorized to use.

## M2 · The question bank

## M3 · Gameplay

## M4 · Automated tests and server preparation

## M5 · API documentation and deployment

## M6 · The SE1 portfolio and the release

## M7 · The Test Report
