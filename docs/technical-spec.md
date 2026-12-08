# Technical specification: Scholar's Run API

Version 1.0.0, SE1 final build. Developer: Paul Harren Raquid (SaHakki), BSCS 3-1. Group: 3C.

## 1. Purpose and scope

Scholar's Run is a competitive tournament game for the SorSU Bulan Campus Library. Players join a hosted game session, travel between campus locations, answer questions, earn points, manage Energy, and compete for the highest score.

Hosts manage game sessions and provide the questions used during gameplay. Administrators manage accounts and administrative access. The Library Game Hub reads game information and session results through the API.

SE1 delivers the backend REST API, including account authentication, question management, game sessions, gameplay, scoring, results, and API documentation. SE2 will build the frontend that consumes these endpoints and provides the player, host, and administrator interfaces.

## 2. Architecture

![Architecture](diagrams/architecture.png)

A request enters the Express application and passes through security headers, CORS handling, request logging, and JSON body parsing. Requests under `/api/v1` are matched to routes, validated where required, and passed to controllers. Controllers call services, which coordinate business rules and repositories. Repositories use Sequelize to access the PostgreSQL database. Unmatched routes and thrown errors are handled by centralized middleware.

| Layer | Folder | Responsibility | Never |
|---|---|---|---|
| Routes | `src/routes` | Defines HTTP methods, paths, middleware, and controller handlers. | Contain business rules or database queries. |
| Validators | `src/validators` | Validate and constrain incoming request parameters and bodies. | Decide gameplay outcomes or access the database directly. |
| Controllers | `src/controllers` | Receive validated requests, call services, and format HTTP responses. | Implement business rules or perform database queries. |
| Services | `src/services` | Enforce application rules and coordinate operations and transactions. | Handle HTTP routing or directly format Express responses. |
| Repositories | `src/repositories` | Encapsulate database reads, writes, and queries. | Decide HTTP status codes or implement application workflows. |
| Models | `src/models` | Define Sequelize models and their database relationships. | Handle HTTP requests or contain controller logic. |

The application also uses middleware for authentication, validation, not-found handling, and centralized error responses. Helmet provides security headers, CORS restricts browser origins, and Morgan logs requests outside the test environment.

## 3. Data

Scholar's Run uses PostgreSQL with 10 database tables. Sequelize models and migrations define the application's data structure.

See the [Data Dictionary](data-dictionary.md) for descriptions of the tables and columns.

![ERD](diagrams/erd.png)

The database enforces data integrity through primary keys, foreign keys, unique constraints, and other migration-defined constraints. Named constraints that clients may encounter are translated into consistent API errors through `src/errors/constraint-map.js`.

| Database constraint | HTTP status | API error code |
|---|---:|---|
| `uq_seats_session_nickname` | 409 | `NICKNAME_TAKEN` |
| `uq_attempts_visit_question` | 409 | `ALREADY_ANSWERED` |
| `users_school_id_key` | 409 | `SCHOOL_ID_TAKEN` |
| `users_email_key` | 409 | `EMAIL_TAKEN` |

Unlisted database constraints return HTTP 409 with the generic code `CONFLICT`.

## 4. Security

| Concern | Decision |
|---|---|
| Passwords | Passwords are hashed using bcrypt rather than stored as plain text. |
| Login and tokens | Users authenticate through the login endpoint and receive a JWT. Protected routes require authentication. Tokens have a 60-minute lifetime. |
| Roles | Role-based middleware checks authenticated users and restricts routes to permitted roles, such as HOST and ADMIN. |
| Input | Request validators check incoming data before controllers and services process it. |
| Game trust boundary | The server determines correct answers, points, Energy changes, visit completion, rewards, elimination, and final scores. Clients submit choices but cannot determine their own results. |
| Browsers (CORS) | CORS allows configured origins from `CORS_ORIGINS`. Helmet adds security-related HTTP headers. |
| The Hub | The results endpoint uses the configured `HUB_API_KEY` to protect Hub-facing result access. |

The authentication routes provide registration, login, and retrieval of the authenticated account. The `require-user` middleware rejects unauthenticated requests and checks role permissions when a route requires specific roles.

## 5. Quality

The automated Jest test suite contains 106 tests across 12 test suites, with 92.45% source line coverage.

The Postman collection contains 153 requests and 246 tests, with zero failures in the completed run.

The `npm run check` command executes the project's automated quality checks, including tests, coverage, API documentation, deployment checks, and integration-related checks.

The final portfolio documentation and diagram checks are included in the Week 16 verification process.

## 6. Deployment

The API is deployed as a Render web service backed by a PostgreSQL database.

- **Live API:** https://scholars-run-api-raquid.onrender.com/api/v1
- **Health endpoint:** https://scholars-run-api-raquid.onrender.com/api/v1/health
- **Swagger UI:** https://scholars-run-api-raquid.onrender.com/api/v1/docs/
- **OpenAPI document:** https://scholars-run-api-raquid.onrender.com/api/v1/openapi.json

The Render start command is `npm run start:render`. It runs the configured production startup process and starts the Express server.

Deployment configuration is provided through environment variables, including `DATABASE_URL`, `DB_SSL`, `JWT_SECRET`, `ADMIN_PASSWORD`, `ADMIN_SCHOOL_ID`, `HUB_API_KEY`, and `CORS_ORIGINS`.

The free Render web service may sleep after a period of inactivity, resulting in a delay on the first request after sleeping. The free PostgreSQL database has a limited lifetime, and the deployment does not include a persistent disk.

## 7. Decisions and their reasons

| Decision | Reason | Accepted cost | Alternative not taken |
|---|---|---|---|
| Express 5 with layered routes, controllers, services, and repositories | Separates HTTP handling, application rules, and database access, making the backend easier to maintain and test. | More folders, files, and coordination between layers. | Putting all application logic inside route handlers. |
| PostgreSQL with Sequelize | Provides relational integrity, transactions, migrations, and structured data relationships. | Requires database setup, migrations, and ORM configuration. | Using an unstructured database without relational constraints. |
| JWT authentication with bcrypt password hashing | Protects account credentials and supports authenticated API requests without storing plain-text passwords. | Token expiry and authentication state must be handled by clients; password hashing also adds processing time. | Plain-text passwords or unauthenticated protected endpoints. |
| Server-authoritative gameplay | Prevents clients from changing scores, Energy, correct answers, rewards, or elimination results. | More gameplay logic and validation must run on the backend, increasing server-side implementation work. | Allowing the frontend to calculate and submit final game results. |
| Database unique constraints with centralized conflict mapping | Protects data integrity even when concurrent requests attempt duplicate operations and gives clients consistent conflict responses. | Database constraints and their API error mappings must be maintained when the schema changes. | Relying only on frontend checks or service-level checks. |
| Lazy timer finalization | Finalizes expired games when relevant game or result operations access them, avoiding a separate background worker. | An expired game may not be finalized until another operation accesses it. | Maintaining a continuously running timer job. |
| Render deployment | Provides a hosted API and PostgreSQL environment for integration and demonstration. | Free-tier sleeping, database lifetime limits, and limited persistent storage. | Requiring every evaluator to run the backend locally. |

