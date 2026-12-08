# User Guide: Scholar's Run API

This guide explains how players, hosts, administrators, and the Library Game Hub interact with the Scholar's Run API.

**Base URL:** https://scholars-run-api-raquid.onrender.com/api/v1

**Swagger UI:** https://scholars-run-api-raquid.onrender.com/api/v1/docs/

All protected application endpoints require an authenticated account. Include the JWT in the request header:

`Authorization: Bearer YOUR_TOKEN`

## Players

### 1. Create an account

Register using:

`POST /auth/register`

Provide the required account information, including school ID, name, email, and password.

A successful registration creates an account that can log in to the API.

### 2. Log in

Use:

`POST /auth/login`

The response provides an authentication token. Keep the JWT and include it in the Authorization header when accessing protected endpoints.

To retrieve the currently authenticated account, use:

`GET /auth/me`

### 3. Join a game

Use:

`POST /sessions/{code}/players`

Replace `{code}` with the game session's join code.

A player's seat belongs to their account. If the same account joins again, the existing seat is reused instead of creating another seat.

To see the players in a session:

`GET /sessions/{code}/players`

### 4. Play the game

Start your run:

`POST /sessions/{code}/runs`

Retrieve your current run:

`GET /sessions/{code}/runs/me`

Move to an adjacent campus location:

`POST /sessions/{code}/locations`

Retrieve the unanswered questions at your current location:

`GET /sessions/{code}/locations/{locationId}/questions`

Submit an answer:

`POST /sessions/{code}/answers`

The game follows these rules:

- Players begin with 5 Energy.
- A correct answer awards 20 points.
- An incorrect answer deducts 1 Energy.
- Reaching 0 Energy eliminates the player.
- All questions at the current location must be answered before moving.
- Previously visited locations cannot be revisited until all eight locations have been visited.
- The Manggahan reward grants 1 Energy.
- The Clinic reward grants 1 Energy.
- The Library reward grants 2 Energy.
- Answering all 10 Social Hall questions correctly applies a 2.5× score multiplier.
- Final points are preserved even when a player is eliminated.

The eight locations are Admin Building, Manggahan, The Clinic, The Library, The Social Hall, ICT Building, BME Building, and CICT Building.

### 5. Check leaderboard and results

View the current leaderboard:

`GET /sessions/{code}/leaderboard`

View the session's results:

`GET /sessions/{code}/results`

A player counts as **completed** when their run reaches the FINISHED status. An eliminated player is not counted as completed.

## Hosts

Hosts are accounts with the HOST role. An administrator must assign this role before the account can access host-only endpoints.

### 1. Prepare game questions

Hosts manage questions under their session:

- `POST /sessions/{code}/questions` — create a question.
- `POST /sessions/{code}/questions/bulk` — create multiple questions.
- `GET /sessions/{code}/questions` — list questions.
- `GET /sessions/{code}/questions/{questionId}` — retrieve a question.
- `PUT /sessions/{code}/questions/{questionId}` — update a question.
- `DELETE /sessions/{code}/questions/{questionId}` — delete a question.
- `PUT /sessions/{code}/questions/{questionId}/cover` — upload a question picture.

Before starting a game, prepare at least one question in each of the seven non-Social Hall locations and exactly ten questions for the Social Hall.

### 2. Create and open a game

Create a session:

`POST /sessions`

The API returns a session and its join code. Share the code with players so they can join.

Retrieve session information:

`GET /sessions/{code}`

Change the session status:

`PATCH /sessions/{code}`

Follow the permitted session status transitions to open the lobby and start gameplay.

### 3. Run the game

Hosts can retrieve session information and monitor its players.

The game uses a shared timer. Players compete by answering questions, earning points, and managing Energy.

When the game finishes, players can view the leaderboard and results through the session endpoints.

## Admins

Administrators manage user accounts and assign roles.

The administrator-only endpoints are:

- `GET /users` — list registered accounts.
- `PATCH /users/{id}/role` — change an account's role.

Roles determine which protected API operations an account can access. For example, question management and session creation require the HOST role, while user and role management require ADMIN.

When a new server is deployed, the initial administrator account is created using the configured `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` environment variables through the deployment startup script.

Administrators can promote an account to HOST so that it can create and manage games.

## The Library Game Hub

The Library Game Hub uses the Hub Contract endpoints to retrieve information about Scholar's Run.

### Public information

`GET /health`

Checks the API and database health.

`GET /game-info`

Returns the game's registered information, including its name, version, and supported player limits.

### Finished game results

`GET /results`

This endpoint is protected by the `X-Hub-Key` header.

Example:

`GET /api/v1/results`

Header:

`X-Hub-Key: YOUR_HUB_API_KEY`

The optional `since` query parameter allows the Hub to request results updated since a particular timestamp.

Example:

`GET /api/v1/results?since=2026-12-01T00:00:00Z`

The results endpoint provides finished game information and player results for Hub integration. Only completed runs are counted as completed; eliminated runs are not counted as completed.

## When Something Goes Wrong

The API uses HTTP status codes and structured error responses to communicate problems.

| HTTP status | Meaning | What to do |
|---|---|---|
| 400 | Bad request | Check the request format and parameters. |
| 401 | Unauthorized | Log in again and provide a valid JWT. |
| 403 | Forbidden | Check whether your account has the required role. |
| 404 | Not found | Check the session code, question ID, or resource. |
| 409 | Conflict | Check whether the operation violates an existing database rule. |
| 422 | Validation error | Correct the submitted fields and try again. |
| 500 | Internal server error | Report the issue to the API developer. |

### Important application error codes

| Error code | Meaning |
|---|---|
| `NICKNAME_TAKEN` | Another player already uses that nickname in the session. |
| `ALREADY_ANSWERED` | The question has already been answered during the current visit. |
| `SCHOOL_ID_TAKEN` | An account already uses the submitted school ID. |
| `EMAIL_TAKEN` | An account already uses the submitted email. |
| `CONFLICT` | A database constraint was violated that does not have a specific mapped error code. |

### Authentication and access problems

- If a token is missing or invalid, authenticate again.
- If an endpoint requires HOST or ADMIN, ask an administrator to assign the appropriate role.
- If a request fails validation, check the required fields and allowed values.

For complete endpoint details, request schemas, and response examples, use the Swagger UI documentation.