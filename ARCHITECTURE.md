# Krikbuzz Live — System Architecture 🏏

## 1. Project Overview

Krikbuzz Live is a full-stack cricket match centre developed for the India AI Open Round 2 challenge.

The application provides a simulated ball-by-ball cricket experience with a live scoreboard, match history, user authentication, over predictions, fan chat, leaderboard and an AI-powered cricket question-answering interface.

The system uses a JavaScript frontend, Node.js and Express backend, SQLite database and WebSocket communication. The frontend and backend are deployed together on Vercel.

## 2. High-Level System Architecture

```mermaid
flowchart TD
    U[User / Cricket Fan]
    A[Admin]
    F[Responsive Frontend - HTML CSS JS]
    API[Express REST API]
    AUTH[JWT Authentication]
    DB[(SQLite Database)]
    WS[WebSocket Server]
    SIM[Ball Simulator]
    AI[Ask the Match / Optional Gemini]
    V[Vercel Deployment]

    U --> F
    A --> F
    F --> API
    F <-->|Real-time events| WS
    API --> AUTH
    API <--> DB
    SIM --> DB
    SIM --> WS
    API --> AI
    AI --> DB
    V --- F
    V --- API
    V --- WS
```

## 3. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | HTML5 | Page structure |
| Styling | CSS3 | Responsive dark dashboard |
| Client logic | JavaScript | UI interactions and API calls |
| Backend | Node.js | Server runtime |
| API | Express.js | REST endpoints |
| Authentication | JWT | Token-based authentication |
| Password security | bcryptjs | Password hashing |
| Database | SQLite / better-sqlite3 | Application data storage |
| Real-time communication | WebSocket / ws | Ball, commentary and chat events |
| AI integration | Gemini API (optional) | Match Q&A and commentary |
| Deployment | Vercel | Public application hosting |
| Database configuration | Supabase PostgreSQL | Configured database project for future application migration |

## 4. Main Application Modules

### 4.1 Authentication Module

- User registration and login.
- Password hashing using bcryptjs.
- JWT token generation and verification.
- Bearer-token authentication for protected APIs.
- Fan and administrator role handling.

### 4.2 Live Match Module

- Maintains a demo cricket match between Chennai Super Kings and Mumbai Indians.
- Generates simulated ball-by-ball events.
- Maintains the scoreboard, wickets, overs and run rate.
- Stores ball sequence numbers for match history.
- Broadcasts new deliveries to connected clients.

### 4.3 WebSocket Module

The WebSocket server provides real-time communication.

Supported event types:

- `ball` — new delivery and scoring information.
- `commentary` — delivery commentary updates.
- `chat` — new fan chat messages.
- `connected` — connection confirmation.

The client reconnects automatically and uses the last received sequence number to request missed deliveries.

### 4.4 Prediction Module

- Users predict the total runs in the next over.
- One prediction per user, match, innings and over.
- Server-side validation prevents duplicate predictions.
- Predictions are locked once the over starts.

### 4.5 Fan Chat Module

- Authenticated users can participate in match discussions.
- Basic message moderation is implemented.
- Rate limiting restricts users to five messages per ten seconds.
- Approved messages are stored and broadcast to connected clients.

### 4.6 Leaderboard Module

- Retrieves prediction and scoring information.
- Displays ranked users and their points.
- Provides a leaderboard view for the match.

### 4.7 Ask the Match AI Module

- Accepts natural-language questions about the match.
- Uses match and ball information as context.
- Supports deterministic database-grounded responses.
- Optional Gemini integration provides AI-generated answers and commentary.

## 5. Database Design

The application defines six primary tables.

| Table | Important fields | Purpose |
|---|---|---|
| users | id, name, email, password_hash, role | User accounts |
| matches | id, team_a, team_b, status, innings, current_score, wickets, legal_balls | Match information |
| balls | id, match_id, seq, batter, bowler, batter_runs, total_runs, wicket, ai_commentary | Ball-by-ball history |
| predictions | id, user_id, match_id, innings, over_number, bucket, points | User predictions |
| chat_messages | id, user_id, match_id, message, moderation_status | Fan conversations |
| leaderboard | user_id, match_id, total_points, correct_predictions, total_predictions | Prediction rankings |

### Relationships

- A user can create multiple predictions.
- A user can send multiple chat messages.
- A match contains multiple ball records.
- A match contains multiple predictions and chat messages.
- The leaderboard tracks user performance for each match.

Unique constraints prevent duplicate user emails, duplicate ball sequence numbers and duplicate predictions for the same user and over.

## 6. API Architecture

The Express backend exposes REST endpoints.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Backend health check |
| POST | `/api/auth/signup` | Register user |
| POST | `/api/auth/login` | Authenticate user |
| GET | `/api/matches` | Retrieve matches |
| GET | `/api/matches/:id/balls?since=0` | Retrieve ball history |
| GET | `/api/matches/:id/leaderboard` | Retrieve leaderboard |
| POST | `/api/matches/:id/predictions` | Submit prediction |
| GET | `/api/matches/:id/chat` | Retrieve chat |
| POST | `/api/matches/:id/chat` | Send chat message |
| POST | `/api/matches/:id/ask` | Ask match-related questions |
| POST | `/api/matches/:id/simulate` | Admin match simulation |

### WebSocket Endpoint

```text
/ws?matchId=demo&since=0&token=YOUR_JWT
```

The connection uses JWT authentication and sequence-based replay.

## 7. Authentication and Data Flow

### Login Flow

1. User submits email and password.
2. Frontend sends credentials to the Express login endpoint.
3. Backend verifies the password using bcryptjs.
4. Backend generates a JWT token.
5. Frontend stores the token and sends it with subsequent protected requests.
6. Backend validates the token before allowing protected operations.

### Live Match Flow

1. The match simulator generates a delivery.
2. The backend calculates the updated match information.
3. Ball information is stored in SQLite.
4. The WebSocket server broadcasts the event.
5. Connected frontend clients receive the event.
6. The scoreboard and ball feed update.

### Prediction Flow

1. User selects a prediction bucket.
2. Frontend submits the prediction with an authentication token.
3. Backend validates the user, innings and over.
4. The prediction is stored in the database.
5. Duplicate submissions are rejected through database constraints.

## 8. Deployment Architecture

The project is deployed on Vercel.

**Production URL:**

https://krikbuzz-cricketmatch-six.vercel.app/

**Source repository:**

https://github.com/banupriyabalakrishnan1503-droid/krikbuzz-cricketmatch

The application serves frontend files from the `public/` directory and exposes backend routes through Express.

### Deployment considerations

- The application currently uses SQLite through `better-sqlite3`.
- The database is configured to use `/tmp` when running on Vercel.
- Vercel temporary filesystem storage is not persistent across deployments or instances.
- The application has not yet completed its migration to Supabase for primary application data.
- WebSocket connections and local in-memory state require additional consideration when running across multiple serverless instances.

## 9. Engineering Trade-offs

| Design decision | Advantage | Limitation |
|---|---|---|
| SQLite | Simple setup and local development | Not suitable for persistent multi-instance Vercel storage |
| WebSockets | Low-latency event delivery | Local connection state is not shared across instances |
| JWT | Stateless authentication tokens | Requires secure secret management |
| Simulated match | Reproducible cricket demonstration | Not a real external cricket data feed |
| Optional Gemini | AI-assisted match interaction | Requires an API key and external availability |
| Basic moderation | Simple message filtering | Not a comprehensive AI moderation system |

## 10. Future Improvements

1. Complete migration from SQLite to Supabase PostgreSQL.
2. Implement durable real-time event distribution using Supabase Realtime or Redis Pub/Sub.
3. Improve prediction settlement and leaderboard scoring.
4. Implement complete cricket scoring rules, strike rotation and innings transitions.
5. Add comprehensive integration and API contract tests.
6. Improve chat moderation and abuse prevention.
7. Add monitoring, logging and performance testing.

## 11. Security Considerations

- Passwords are hashed using bcryptjs.
- JWT secrets are supplied through environment variables.
- Protected operations require authentication.
- Administrator operations require role validation.
- Chat messages are subject to rate limiting and moderation.
- Environment files and secrets must not be committed to GitHub.
- Privileged Supabase keys must remain server-side.

## 12. Conclusion

Krikbuzz Live demonstrates a full-stack cricket match centre combining REST APIs, authentication, database-backed match information, WebSocket communication, predictions, fan engagement and AI-assisted match interaction.

The architecture prioritizes a runnable demonstration and clear separation of application modules, while documenting the improvements required for persistent, multi-instance production deployment.