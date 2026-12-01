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
- Dates worked: Dec 1, 2026 · Time spent: 4 hours
- Goal: To expand the API with question bank functionality so hosts can manage questions efficiently, retrieve questions with pagination and filtering, and upload question pictures.
- What I built: Added a picture column to the questions table through a database migration. Implemented paginated question listing with sorting, searching, and location filtering. Added bulk question creation using database transactions so that a batch is created completely or not at all. Implemented host-only question management with session ownership checks and restrictions that prevent editing questions after a session starts. Enforced the Social Hall's 10-question limit. Added question picture uploads supporting PNG and JPEG files up to 1 MB, with server-generated filenames and static file serving. Added support for retrieving a session together with its questions using `?include=questions`.
- Evidence: [PR #5 — Question bank and picture uploads](https://github.com/SaHakki/scholar-s-run-api/pull/5) · `9be006b` (question bank implementation) · `542e190` (M2 merge into main)
- Problem I hit: The picture upload requests initially failed in the Postman Collection Runner because the selected files were not being included consistently. I also encountered a question-not-found error caused by a stale question ID variable and a session-not-editable error when testing against a session that was already active.
- How I solved it: I checked the multipart form-data field and file selection, corrected the request sequence, and ensured the collection used the correct question ID. I created a fresh waiting session for the valid upload test and kept the edit restriction test for an active session. I then reran the M2 folder successfully with 30 tests passing and zero failures. The complete collection later passed 122 tests with zero failures.
- Decision I made and why: I kept the existing multiple-choice question structure with four choice columns and a single `correct_choice` field instead of introducing a separate choices table. I also kept question management restricted to the host who owns the session and enforced the Social Hall's 10-question limit to preserve the game's design.
- Changes to my design set: Added a nullable picture field to questions and defined the question bank's pagination, filtering, bulk creation, and picture upload behavior. Added the Social Hall question limit to the game rules.
- What I would explain to a classmate: Database transactions help preserve data consistency. When creating multiple questions in one batch, a transaction ensures that either all questions are saved or none are saved if an error occurs. Pagination also makes large lists easier to retrieve without sending every record in one response.
## M3 · Gameplay
- Dates worked: Dec 1 to Dec 2, 2026 · Time spent: 9 hours
- Goal: To implement the complete gameplay and tournament flow of Scholar's Run, allowing players to participate in a session, visit campus locations, answer questions, earn rewards, and compete through a leaderboard and final results.
- What I built: Implemented player runs and gameplay progression. Added location visits, location routes, question attempts, and reward claims. Implemented answer processing, gameplay scoring, tournament completion, leaderboards, and final results. Added the necessary models, repositories, services, controllers, routes, and validators. Added a database migration enforcing unique answers per visit and updated the demo finished-game seeder.
- Evidence: [PR #6 — Complete Gameplay and Tournament Flow](https://github.com/SaHakki/scholar-s-run-api/pull/6) · `43360ab` (gameplay implementation) · PR #6 merged into `main`.
- Problem I hit: During Postman testing, some requests depended on the order in which players started their runs and the game progressed. The automated fresh-database check also reported failures in the Postman collection even though the manual Newman run passed.
- How I solved it: Adjusted the Postman request sequence so that gameplay and leaderboard requests ran at the correct stages of the session. After these adjustments, the complete manual collection passed 246 assertions with zero failures. The fresh-database automation discrepancy remains for further investigation.
- Decision I made and why: I kept the gameplay aligned with the original Scholar's Run concept: players start with 5 Energy, receive 20 points for each correct answer, and lose 1 Energy for each incorrect answer. Players are eliminated when their Energy reaches zero, but their accumulated points are preserved. Location rewards and the Social Hall perfect-score multiplier are handled according to the game's rules. I also enforced unique answers per visit to prevent duplicate answer submissions.
- Changes to my design set: Added the gameplay data structures for runs, location visits, question attempts, reward claims, and location routes. Expanded the API design to include gameplay progression, answer submission, leaderboards, and tournament results.
- What I would explain to a classmate: A gameplay system needs more than just endpoints for answering questions. It must track each player's progress, validate actions against the current session state, preserve scoring and rewards, and calculate rankings consistently. Database transactions help ensure that related gameplay changes are saved together.
## M4 · Automated tests and server preparation

## M5 · API documentation and deployment

## M6 · The SE1 portfolio and the release

## M7 · The Test Report
