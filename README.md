# Krikbuzz Live 🏏

A runnable full-stack cricket match centre built for the India AI Open Round 2 challenge.

## Included

- Express API with the required `/api/health`, authentication, matches, balls, predictions, leaderboard, chat, ask and admin simulation routes.
- SQLite persistence (local, zero external database setup).
- JWT authentication and bcrypt password hashing.
- Server-enforced fan/admin roles.
- Always-live `demo` match simulator (default 2.5 seconds between deliveries).
- Sequenced ball storage and WebSocket live updates.
- WebSocket reconnect replay using `since` sequence number.
- Predictions with one-per-user/over uniqueness and locking after over starts.
- Chat with five-message-per-ten-second rate limiting and moderation HTTP 422.
- Ask the Match with deterministic database-grounded answers.
- Optional Gemini integration for grounded answers and commentary.
- Responsive dark dashboard.

## Requirements

- Node.js 20 or newer
- npm

## Run in VS Code (Windows)

1. Extract the ZIP.
2. Open the extracted `krikbuzz-live` folder in VS Code.
3. Open Terminal → New Terminal.
4. Install dependencies:

   ```bash
   npm install
   ```

5. Create your environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

6. Open `.env` and change `JWT_SECRET` and the admin password.
7. Start the app:

   ```bash
   npm run dev
   ```

8. Open http://localhost:5000

The simulator starts automatically. It creates a local `data/krikbuzz.sqlite` database on first run.

## Demo admin

The initial admin account is created from `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`. Sign in with those credentials. Change the default password before exposing the application publicly.

## Gemini (optional)

Add a Gemini API key to `GEMINI_API_KEY` in `.env` and restart. Without a key, Ask the Match uses deterministic database queries and commentary uses grounded fallback templates. Live score broadcasting does not wait for AI.

## Required API examples

Health:

```bash
curl http://localhost:5000/api/health
```

Signup:

```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"fan@example.com\",\"password\":\"password123\",\"name\":\"Cricket Fan\"}"
```

Read balls:

```bash
curl "http://localhost:5000/api/matches/demo/balls?since=0"
```

WebSocket:

```text
ws://localhost:5000/ws?matchId=demo&since=0&token=YOUR_JWT
```

## Important engineering notes / limitations

This is a runnable challenge implementation, not a claim of production-scale readiness.

- SQLite is used to make local setup simple and reproducible. For production multi-instance deployment, migrate to PostgreSQL/Supabase and use Redis Pub/Sub.
- The current WebSocket hub is single-instance. The included replay approach is suitable for the local demo; a high-throughput multi-instance design needs a durable event cursor and atomic subscribe/replay coordination.
- The bundled moderation is a conservative starter filter, not a full AI safety classifier. Connect a moderation model/provider before claiming comprehensive AI moderation.
- The current simulator demonstrates scoring events and a team score. A full professional scorecard needs persistent batter/bowler state, strike rotation, partnerships, innings transitions and complete cricket dismissal rules.
- Predictions are accepted and stored; over settlement and points awarding should be completed before treating the leaderboard as competition-ready.
- Verify the exact challenge contract against the evaluator's tests and test the deployed link. Do not claim 50-client latency or 100,000 concurrent capacity until measured.

## Deployment

The frontend is served by the Express server, so deploy the whole Node service to Render or another persistent Node host. Configure:
- `JWT_SECRET`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `GEMINI_API_KEY` (optional)
- `PORT` (provided by host)

Attach a persistent disk and mount it so the `data/` directory survives restarts. For a serious deployment, migrate SQLite to managed PostgreSQL and add Redis Pub/Sub before running multiple backend instances.

## Scripts

- `npm run dev` – development server with Node watch mode
- `npm start` – production server
- `npm test` – Node test runner (add/extend contract and integration tests before submission)
