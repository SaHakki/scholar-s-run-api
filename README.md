# Scholar's Run API

## SE1 Portfolio

The complete SE1 documentation describes the implemented system, its architecture, database, API, gameplay, and deployment.

- [Technical Specification](docs/technical-spec.md)
- [Data Dictionary](docs/data-dictionary.md)
- [API Reference](docs/api-reference.md)
- [User Guide](docs/user-guide.md)
- [SE2 Handoff](docs/se2-handoff.md)
- [Development Journey](docs/development-journey.md)
- [System Diagrams](docs/diagrams/)

[![Check](https://github.com/SaHakki/scholar-s-run-api/actions/workflows/check.yml/badge.svg)](https://github.com/SaHakki/scholar-s-run-api/actions/workflows/check.yml)

Live API: https://scholars-run-api-raquid.onrender.com/api/v1

[API Documentation (Swagger UI)](https://scholars-run-api-raquid.onrender.com/api/v1/docs/)

Backend API for **Scholar's Run**, a tournament game for the SorSU Bulan Campus library.  
CS 313 Software Engineering 1, A.Y. 2026-2027.

- Developer: Paul Harren Raquid (SaHakki), BSCS 3-1
- Group and game concept: 3C

This is my own build of my group's game concept. Every commit in this repository was made by me, with Git, on my own computer or in my own Codespace.

## Tech stack

| Layer | Tool |
|---|---|
| Runtime | Node.js 22 LTS or newer |
| Web framework | Express 5 |
| Database | PostgreSQL 16 or newer |
| ORM and migrations | Sequelize 6 with sequelize-cli |

## Setup

```bash
git clone [repository-url]
cd [folder-name]
npm install
```

Copy `.env.example` to `.env`, then put your own PostgreSQL password in `DB_PASSWORD`.

```bash
npm run db:create     # first time only
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

## Environment variables

| Key | Example | Purpose |
|---|---|---|
| NODE_ENV | development | Which config block to use |
| PORT | 3001 | Port the API listens on (the library assigns the final port at deployment) |
| DB_HOST | 127.0.0.1 | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | your_game_slug | Database name: your game slug, with underscores |
| DB_USER | postgres | Database user |
| DB_PASSWORD | (your own) | Database password. Never commit this. |
| HUB_API_KEY | dev-hub-key | Key the Library Game Hub sends to read results. The library gives the real one at deployment. |

## Endpoints (Hub Contract v1.3)

Base URL: `http://localhost:3001/api/v1`

### Library Game Hub endpoints

| Method | Path | Purpose | Success |
|---|---|---|---|
| GET | `/health` | Is the API up and can it reach the database? | 200 (503 when the database is down) |
| GET | `/game-info` | Slug, name, group, developer, description, player limits, version | 200 |
| GET | `/results` | Finished games, every player, and the top 3. Needs the `X-Hub-Key` header. Optional `?since=` | 200 (401 without the key) |

### Session and player endpoints

| Method | Path | Who may call |
|---|---|---|
| POST | `/sessions` | Host |
| GET | `/sessions/:code` | Authenticated user |
| PATCH | `/sessions/:code` | Session-owning host |
| POST | `/sessions/:code/players` | Authenticated user |
| GET | `/sessions/:code/players` | Authenticated user |

### Question endpoints

All question endpoints require an authenticated host.

| Method | Path | Who may call |
|---|---|---|
| GET | `/sessions/:code/questions` | Host |
| POST | `/sessions/:code/questions` | Host |
| GET | `/sessions/:code/questions/:questionId` | Host |
| PUT | `/sessions/:code/questions/:questionId` | Host |
| DELETE | `/sessions/:code/questions/:questionId` | Host |

## Postman test accounts

The following seeded accounts are used for API testing through the temporary `X-Demo-User` request header.

| Account | School ID | Role |
|---|---|---|
| Alex | `2099-1001` | Host |
| Pao | `2099-1002` | Player |
| Dale | `2099-1003` | Player |
| Riley | `2099-1006` | Second host |

These demo accounts and the `X-Demo-User` header are for development and testing, not production authentication.

## What "completed" means in my game

A player is considered completed if their run has a `FINISHED` status when the tournament ends. Players with an `ELIMINATED` status are marked as not completed. Eliminated players remain in the final results with their final scores but do not receive a leaderboard rank or podium placement.

## Tables

| Table | Purpose |
|---|---|
| `users` | Stores user account information, including name, role, school ID, and email. |
| `game_sessions` | Stores tournament sessions, join codes, status, host, and start/end times. |
| `seats` | Connects users to tournament sessions and stores their in-game nicknames. |
| `runs` | Stores player status, Energy, accumulated points, final score, and run timestamps. |
| `locations` | Stores campus locations available in the game. |
| `location_routes` | Defines connections between campus locations. |
| `questions` | Stores the questions used during gameplay. |
| `location_visits` | Records locations visited during player runs. |
| `question_attempts` | Records players' question-answer attempts. |
| `location_rewards_claimed` | Records rewards claimed by players. |

## Database scripts

| Command | What it does |
|---|---|
| `npm run db:migrate` | Runs migrations that have not run yet |
| `npm run db:migrate:status` | Lists every migration as up or down |
| `npm run db:seed` | Loads the seed data |
| `npm run db:check` | Counts the rows in every table |
| `npm run db:reset` | Empties the database, rebuilds every table and reloads the seed data |
| `npm run check` | Runs the same automatic check that GitHub runs after every push |

## Automated tests

The project uses Jest for unit and HTTP integration tests, with Supertest for sending requests through the Express application.

Before running the tests, make sure PostgreSQL is running and your `.env` file has the correct database connection settings. The test environment uses a separate database named `<DB_NAME>_test`, so the development database is not used.

```bash
# Run all unit and HTTP integration tests
npm test

# Run all tests and generate a coverage report
npm run test:coverage
```

The test setup automatically creates the test database if needed, rebuilds its schema, runs all migrations, and loads the seed data before the tests execute.

Coverage reports are generated in the `coverage/` directory. The terminal displays the statement, branch, function, and line coverage summaries.

## Deploying to Render

The API is deployed on Render using the repository's `render.yaml` Blueprint configuration.

1. Connect the GitHub repository to Render.
2. Create the PostgreSQL database and web service using the Blueprint.
3. Configure the required environment variables in Render:
   - `DATABASE_URL`
   - `DB_SSL`
   - `JWT_SECRET`
   - `HUB_API_KEY`
   - `ADMIN_SCHOOL_ID`
   - `ADMIN_PASSWORD`
   - `CORS_ORIGINS`
4. Deploy the `main` branch.
5. Check the live API health endpoint:

   `https://scholars-run-api-raquid.onrender.com/api/v1/health`

The free Render web service may sleep after inactivity. Its first request after sleeping may take approximately one minute to respond.
