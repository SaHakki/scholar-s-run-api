# SE2 Handoff: Building the Scholar's Run Frontend

## Connection

| Item | Value |
|---|---|
| Base URL (production) | `https://scholars-run-api-raquid.onrender.com/api/v1` |
| Base URL (local) | `http://localhost:3001/api/v1` |
| Contract | Hub Contract v1.3; OpenAPI document at `/openapi.json`; Swagger UI at `/docs/`; source: `src/docs/openapi.yaml` |
| CORS | Set `CORS_ORIGINS` to the frontend's exact origin, including protocol and port when applicable. The current local configuration allows `http://localhost:5173`. Add the deployed frontend origin to the Render environment variables when SE2 is deployed. |
| Login | Send credentials to `POST /auth/login`. Store the returned JWT using an appropriate secure authentication strategy and include it in protected requests as `Authorization: Bearer YOUR_TOKEN`. |
| Unauthorized response | On HTTP 401, treat the token as missing, invalid, or expired. Clear the invalid authentication state and ask the user to log in again. |
| First request | The free Render web service may sleep after inactivity. Its first request after sleeping can take longer while the service starts. Show a loading state rather than assuming the API is unavailable immediately. |

## Screens and the endpoints they use

| Screen | Endpoints |
|---|---|
| Registration and Login | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Player Lobby | `GET /game-info`, `GET /sessions/{code}`, `POST /sessions/{code}/players`, `GET /sessions/{code}/players` |
| Player Gameplay | `POST /sessions/{code}/runs`, `GET /sessions/{code}/runs/me`, `POST /sessions/{code}/locations`, `GET /sessions/{code}/locations/{locationId}/questions`, `POST /sessions/{code}/answers` |
| Player Leaderboard and Results | `GET /sessions/{code}/leaderboard`, `GET /sessions/{code}/results` |
| Host Dashboard | `POST /sessions`, `GET /sessions/{code}`, `PATCH /sessions/{code}`, `GET /sessions/{code}/players` |
| Host Question Management | `GET /sessions/{code}/questions`, `POST /sessions/{code}/questions`, `POST /sessions/{code}/questions/bulk`, `GET /sessions/{code}/questions/{questionId}`, `PUT /sessions/{code}/questions/{questionId}`, `DELETE /sessions/{code}/questions/{questionId}`, `PUT /sessions/{code}/questions/{questionId}/cover` |
| Admin User Management | `GET /users`, `PATCH /users/{id}/role` |

All protected endpoints require a valid JWT and the appropriate account role. Host question management and session creation require the HOST role. User management requires ADMIN.

The API also provides `GET /health` for service health and `GET /game-info` for registered game information.

## Important gameplay integration rules

- The server is authoritative for correct answers, scoring, Energy, rewards, visit completion, and elimination.
- Do not calculate or submit final scores from the frontend.
- A correct answer awards 20 points; an incorrect answer deducts 1 Energy.
- Players start with 5 Energy.
- Players must answer all questions at their current location before moving.
- The server determines whether a visit is perfect and whether a reward can be claimed.
- Do not expose the correct answer when displaying questions.
- A run is considered completed only when it reaches FINISHED status. ELIMINATED runs are not completed runs.
- A player can rejoin a session using the same account and retrieve their existing seat.

## Known limits and the SE2 backlog

1. **Persistent question-picture storage:** The current deployment has no persistent disk. Uploaded files may not survive service restarts or redeployments. Evaluate persistent or external object storage before relying on permanent image availability.
2. **Authentication experience:** Implement clear login-expiration handling, protected routes, and appropriate token storage. Users should be redirected to login after an unauthorized response.
3. **Cold-start handling:** The free Render service can sleep after inactivity. Provide loading feedback and handle delayed initial responses gracefully.
4. **API error handling:** Display useful messages for validation errors, authentication failures, forbidden actions, missing resources, and conflicts instead of showing raw server errors.
5. **Responsive gameplay interface:** Make location navigation, question answering, Energy, score, timer, and leaderboard readable on mobile and desktop.
6. **Production database continuity:** The free PostgreSQL database has a limited lifetime. Plan for backups and database migration before long-term use.

The backend API is documented through Swagger UI and the OpenAPI specification. Use these as the primary references when implementing frontend requests and handling response structures.

