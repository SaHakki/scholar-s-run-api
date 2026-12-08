# API reference: Scholar's Run API 1.0.0

Generated from `src/docs/openapi.yaml` by `npm run docs:api`. Base URL: `/api/v1`. Try every endpoint in Swagger UI at `/api/v1/docs/`.

Every error answers `{ "error": { "code": "...", "message": "..." } }`. "Login" means the header `Authorization: Bearer <token>`.

## Hub Contract

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/health` | Is the API up, and can it reach the database? | nothing | 200, 503 |
| GET | `/game-info` | What the Library Game Hub shows about this game | nothing | 200 |
| GET | `/results` | Finished games, every player, and the podium (Hub Contract rule 7) | X-Hub-Key | 200, 400, 401 |

## Accounts

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/auth/register` | Create a PLAYER account | nothing | 201, 400, 409 |
| POST | `/auth/login` | School ID and password in, a token out | nothing | 200, 400, 401 |
| GET | `/auth/me` | The account of the token | login | 200, 401 |
| GET | `/users` | List every account (ADMIN only) | login | 200, 401, 403 |
| PATCH | `/users/{id}/role` | Change an account's role (ADMIN only) | login | 200, 400, 401, 403, 404, 409 |

## Sessions

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/sessions` | Create a game (HOST only) | login | 201, 400, 401, 403 |
| GET | `/sessions/{code}` | Read one game | login | 200, 400, 401, 403, 404 |
| PATCH | `/sessions/{code}` | Start the tournament (owner host only) | login | 200, 400, 401, 403, 404, 409 |

## Players

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/sessions/{code}/players` | Who has joined a game | login | 200, 400, 401, 404 |
| POST | `/sessions/{code}/players` | Join a game, or rejoin it | login | 200, 201, 400, 401, 404, 409 |

## Questions

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/sessions/{code}/questions` | List a game's questions (owner host only) | login | 200, 400, 401, 403, 404 |
| POST | `/sessions/{code}/questions` | Add one question (owner host only) | login | 201, 400, 401, 403, 404, 409 |
| POST | `/sessions/{code}/questions/bulk` | Add many questions in one transaction (owner host only) | login | 201, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/questions/{questionId}` | Read one question (owner host only) | login | 200, 400, 401, 403, 404 |
| PUT | `/sessions/{code}/questions/{questionId}` | Replace a question (owner host only) | login | 200, 400, 401, 403, 404, 409 |
| DELETE | `/sessions/{code}/questions/{questionId}` | Delete a question (owner host only) | login | 204, 400, 401, 403, 404, 409 |
| PUT | `/sessions/{code}/questions/{questionId}/cover` | Upload a picture for a question (owner host only) | login | 200, 400, 401, 403, 404, 409, 413 |

## Gameplay

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/sessions/{code}/runs` | Start your run | login | 200, 201, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/runs/me` | Where am I? Your run and your current visit | login | 200, 400, 401, 403, 404, 409 |
| POST | `/sessions/{code}/locations` | Move to a campus location | login | 200, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/locations/{locationId}/questions` | The questions you still have to answer here | login | 200, 400, 401, 403, 404, 409 |
| POST | `/sessions/{code}/answers` | Answer a question | login | 201, 400, 401, 403, 404, 409 |

## Results

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/sessions/{code}/leaderboard` | The leaderboard of a game | login | 200, 400, 401, 404 |
| GET | `/sessions/{code}/results` | The final results of a finished tournament | login | 200, 400, 401, 404 |

