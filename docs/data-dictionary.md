# Data dictionary

Generated from the database by `npm run docs:dictionary` on 2026-12-08, then described by hand.

### `game_sessions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `session_id` | integer | no | auto number | ; PK | Unique identifier for a game session. |
| `join_code` | character varying(6) | no |  | ; UNIQUE (game_sessions_join_code_key) | Six-character code players use to join the game session. |
| `host_id` | integer | no |  | ; FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT | User account ID of the host who created the session. |
| `status` | character varying(20) | no |  | ; CHECK (ck_game_sessions_status) | Current lifecycle state of the game session. |
| `duration_seconds` | integer | no | `720` |  | Configured duration of the game session in seconds. |
| `started_at` | timestamp with time zone | yes |  |  | Date and time the game session started. |
| `ends_at` | timestamp with time zone | yes |  |  | Scheduled date and time when the game session timer expires. |
| `created_at` | timestamp with time zone | no | `now()` |  | Date and time the game session record was created. |

### `location_rewards_claimed`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `reward_claim_id` | integer | no | auto number | ; PK | Unique identifier for a claimed location reward. |
| `run_id` | integer | no |  | ; FK REFERENCES runs(run_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_location_rewards_run_location) | ID of the player's run that received the reward. |
| `location_id` | integer | no |  | ; FK REFERENCES locations(location_id) ON UPDATE CASCADE ON DELETE RESTRICT; UNIQUE (uq_location_rewards_run_location) | ID of the location where the reward was earned. |
| `energy_awarded` | integer | no |  | ; CHECK (ck_location_rewards_energy_nonnegative) | Amount of Energy awarded by the location reward. |
| `claimed_at` | timestamp with time zone | no | `now()` |  | Date and time the location reward was recorded as claimed. |

### `location_routes`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `location_route_id` | integer | no | auto number | ; PK | Unique identifier for a route connecting two locations. |
| `from_location_id` | integer | no |  | ; FK REFERENCES locations(location_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_location_routes_from_to) | ID of the location from which the route begins. |
| `to_location_id` | integer | no |  | ; FK REFERENCES locations(location_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_location_routes_from_to) | ID of the destination location reachable through the route. |

### `location_visits`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `location_visit_id` | integer | no | auto number | ; PK | Unique identifier for a player's visit to a location. |
| `run_id` | integer | no |  | ; FK REFERENCES runs(run_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_location_visits_run_visit_number) | ID of the player's run associated with the visit. |
| `location_id` | integer | no |  | ; FK REFERENCES locations(location_id) ON UPDATE CASCADE ON DELETE RESTRICT | ID of the location visited during this record. |
| `visit_number` | integer | no |  | ; UNIQUE (uq_location_visits_run_visit_number); CHECK (ck_location_visits_visit_number_positive) | Sequential visit number within the player's run. |
| `is_perfect` | boolean | no | `false` |  | Indicates whether the player answered all questions in the visit correctly. |
| `entered_at` | timestamp with time zone | no | `now()` |  | Date and time the player entered the location. |
| `completed_at` | timestamp with time zone | yes |  |  | Date and time the player completed the location visit. |

### `locations`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `location_id` | integer | no | auto number | ; PK | Unique identifier for a game location. |
| `name` | character varying(100) | no |  | ; UNIQUE (locations_name_key) | Name displayed for the game location. |
| `description` | text | yes |  |  | Optional description of the game location. |
| `energy_reward` | integer | no | `0` |  | Amount of Energy associated with the location's reward. |

### `question_attempts`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_attempt_id` | integer | no | auto number | ; PK | Unique identifier for an answer attempt. |
| `location_visit_id` | integer | no |  | ; FK REFERENCES location_visits(location_visit_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_attempts_visit_question) | ID of the location visit during which the question was answered. |
| `question_id` | integer | no |  | ; FK REFERENCES questions(question_id) ON UPDATE CASCADE ON DELETE RESTRICT; UNIQUE (uq_attempts_visit_question) | ID of the question answered by the player. |
| `selected_choice` | character(1) | no |  | ; CHECK (ck_question_attempts_selected_choice) | Letter of the answer option selected by the player. |
| `is_correct` | boolean | no |  |  | Indicates whether the selected answer was correct. |
| `points_awarded` | integer | no | `0` |  | Number of points awarded for the answer attempt. |
| `energy_delta` | integer | no | `0` |  | Change in the player's Energy caused by the answer attempt. |
| `answered_at` | timestamp with time zone | no | `now()` |  | Date and time the player submitted the answer. |

### `questions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_id` | integer | no | auto number | ; PK | Unique identifier for a question. |
| `session_id` | integer | no |  | ; FK REFERENCES game_sessions(session_id) ON UPDATE CASCADE ON DELETE CASCADE | ID of the game session to which the question belongs. |
| `location_id` | integer | no |  | ; FK REFERENCES locations(location_id) ON UPDATE CASCADE ON DELETE RESTRICT | ID of the location where the question is assigned. |
| `question_text` | text | no |  |  | Text of the question presented to players. |
| `choice_a` | text | no |  |  | Text of answer option A. |
| `choice_b` | text | no |  |  | Text of answer option B. |
| `choice_c` | text | no |  |  | Text of answer option C. |
| `choice_d` | text | no |  |  | Text of answer option D. |
| `correct_choice` | character(1) | no |  | ; CHECK (ck_questions_correct_choice) | Letter identifying the correct answer option. |
| `picture` | character varying(255) | yes |  |  | Optional path or filename of the question's uploaded picture. |

### `runs`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `run_id` | integer | no | auto number | ; PK | Unique identifier for a player's run in a game session. |
| `seat_id` | integer | no |  | ; UNIQUE (runs_seat_id_key); FK REFERENCES seats(seat_id) ON UPDATE CASCADE ON DELETE CASCADE | ID of the player seat associated with the run. |
| `status` | character varying(20) | no |  | ; CHECK (ck_runs_status) | Current state of the player's run. |
| `energy` | integer | no | `5` | ; CHECK (ck_runs_energy_nonnegative) | Amount of Energy currently remaining for the player. |
| `accumulated_points` | integer | no | `0` | ; CHECK (ck_runs_points_nonnegative) | Total points accumulated by the player during the run. |
| `final_score` | numeric | yes |  |  | Final score recorded when the player's run ends. |
| `started_at` | timestamp with time zone | yes |  |  | Date and time the player's run started. |
| `ended_at` | timestamp with time zone | yes |  |  | Date and time the player's run ended. |

### `seats`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `seat_id` | integer | no | auto number | ; PK | Unique identifier for a player's seat in a game session. |
| `session_id` | integer | no |  | ; FK REFERENCES game_sessions(session_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_seats_session_user); UNIQUE (uq_seats_session_nickname) | ID of the game session the player joined. |
| `user_id` | integer | no |  | ; FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT; UNIQUE (uq_seats_session_user) | ID of the user account occupying the seat. |
| `nickname` | character varying(50) | no |  | ; UNIQUE (uq_seats_session_nickname) | Player's display name within the game session. |
| `joined_at` | timestamp with time zone | no | `now()` |  | Date and time the player joined the game session. |

### `users`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | integer | no | auto number | ; PK | Unique identifier for a user account. |
| `full_name` | character varying(100) | no |  |  | Full name associated with the user account. |
| `role` | character varying(10) | no |  | ; CHECK (ck_users_role) | Account role used to determine access permissions. |
| `school_id` | character varying(20) | no |  | ; UNIQUE (users_school_id_key) | Unique school identification number associated with the account. |
| `email` | character varying(255) | no |  | ; UNIQUE (users_email_key) | Unique email address associated with the account. |
| `created_at` | timestamp with time zone | no | `CURRENT_TIMESTAMP` |  | Date and time the user account was created. |
| `password_hash` | character varying(60) | yes |  |  | Hashed password used for account authentication; the original password is not stored. |