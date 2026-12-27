<!-- What the project is, how to run, deploy and test it. -->
<!-- Start here; see ARCHITECTURE.md for design. -->
# Krikbuzz Live

A simulated live cricket match with ball-by-ball updates over WebSocket, predictions, fan chat and AI commentary.

## Status
- Backend: auth, simulator, realtime, predictions, chat and AI are built.
- Frontend: live score and ball feed only. No login, predictions, chat, Ask or voice UI, and no PWA/service worker yet.
- Known bug: the demo replays without a game number, so later games can report "already predicted", and unplayed overs can be scored in a later game.

## Structure
    backend/   config, models, middleware, seed, app.js, server.js
      modules/ auth, matches, simulator, realtime, predictions, chat, ai
    frontend/  index.html, vite.config.js, src/
    tests/     unit/, contract/

## Local setup
Needs Node 20.19+ and MongoDB.

    cp .env.example .env    # set MONGO_URI, ADMIN_PASSWORD, optional LLM_API_KEY
    npm install
    npm run dev             # API on :4000, web on the URL Vite prints

If you change PORT, update the proxy in `frontend/vite.config.js`.

## Deploy as one service
- Build command: `npm install --include=dev && npm run build`
- Start command: `npm start`
- Health check: `/api/health`
- Variables: `NODE_ENV=production`, `MONGO_URI` (e.g. Atlas), `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `LLM_PROVIDER`, `LLM_API_KEY`, optional `REDIS_URL`
- Run **one instance**: every instance starts its own simulator.

**Render:** create a Web Service from the repo with the commands above.
**Railway:** deploy the repo, set the same commands and variables.
**Fly.io:** run `fly launch` (review the generated Dockerfile so it builds the frontend), set secrets with `fly secrets set`, keep one machine always running, then `fly deploy`.

## API
| Method and path | Auth | Result |
|---|---|---|
| GET /api/health | none | `{ status: "ok" }` |
| POST /api/auth/signup `{email,password,name}` | none | `{ token, user }` |
| POST /api/auth/login `{email,password}` | none | `{ token, user }` |
| GET /api/matches | none | `{ matches }` with scoreboard |
| GET /api/matches/:id/balls?since= | none | `{ balls }` |
| POST /api/matches/:id/simulate `{action}` | admin | ball, start or stop |
| POST /api/matches/:id/predictions `{innings,over,bucket}` | user | `{ prediction }`, 409 if locked or repeated |
| GET /api/matches/:id/leaderboard | none | `{ leaderboard }` |
| GET /api/matches/:id/chat | none | `{ messages }` |
| POST /api/matches/:id/chat `{text}` | user | `{ message }`, 422 blocked, 429 limited |
| POST /api/matches/:id/ask `{question}` | none | `{ answer }`, 429 limited |

WebSocket `/ws?matchId=demo&since=<seq>` sends `ball`, `commentary`, `chat`, `leaderboard` and `innings_summary`.

## Tests
    node --test tests/unit/*.test.js
    node --test tests/contract/apiContract.test.js
    node --test tests/contract/wsLoad50.test.js
    BASE_URL=https://your-app.example node --test tests/contract/*.test.js

Contract tests need a running server and create test users and chat messages in its database. `npm test` runs everything, skipping contract tests if no local server is up.
