# Insurance Policy Management Assessment

A JavaScript-only starter implementation for the two assessment tasks. It includes an Express/MongoDB API, CSV/XLSX import using a Node.js Worker Thread, policy search and aggregation, CPU monitoring, durable scheduled-message processing, and a small React dashboard.

## Requirements
- Node.js 20+
- MongoDB running locally or a MongoDB Atlas connection string
- npm

## Setup
1. Copy `.env.example` to `.env` and set `MONGODB_URI`.
2. Install dependencies: `npm install`
3. Start API and React UI together: `npm run dev`
4. Open `http://localhost:5173`; API runs at `http://localhost:5000`.

For production build: `npm run build`, then set `CLIENT_DIST_DIR` if you want Express to serve the built UI. The API itself starts with `npm start`.

## APIs
- `POST /api/upload` — multipart form field `file`; accepts `.csv`, `.xlsx`, `.xls`.
- `GET /api/policies/search?username=email@example.com` — search by email or first name.
- `GET /api/policies/aggregate` — user-wise policy count and policy details.
- `POST /api/messages/schedule` — JSON `{ "message": "...", "day": "2027-01-05", "time": "14:30" }`. Date/time are interpreted in `SCHEDULER_TIMEZONE` (defaults to `Asia/Kolkata`). The scheduled record is stored immediately; when due, its message is inserted into the separate `messages` collection and the schedule is marked processed.
- `GET /api/messages` — list scheduled messages.
- `GET /api/health` — API and database status.
- `GET /api/monitor/cpu` — latest CPU monitor reading.

## Import behavior
The worker reads the spreadsheet, normalizes column names, and upserts Agent, User, UserAccount, LOB, Carrier, and Policy documents. The worker returns a summary. Import is designed to be re-runnable using natural-key upserts, but validate your actual spreadsheet headers and duplicate rules before production use.

Expected input headers include `agent`, `firstname`, `dob`, `address`, `phone`, `state`, `zip`, `email`, `gender`, `userType`, `account_name`, `category_name`, `company_name`, `policy_number`, `policy_start_date`, and `policy_end_date`. Header matching ignores spaces, underscores, and letter case.

## CPU restart note
The monitor samples system-wide CPU usage. After the configured number of consecutive samples at or above the threshold, it exits the Node process with a non-zero code. Run the app under a process manager such as PM2 (`pm2 start server/src/server.js --name insurance-api`) so PM2 can restart it. Do not use this restart behavior on a shared machine without approval; a CPU spike can cause repeated restarts.

## Important assessment notes / assumptions
- The CSV supplied with the assessment does not define a dedicated `username` field in the listed schema. This implementation treats `email` as the username and also permits first-name search. Confirm this assumption with the assessment team.
- MongoDB ObjectIds are generated for records and used as references.
- Scheduled message requests are persisted in `scheduledmessages`; when due, the message is inserted into the separate `messages` collection and the schedule is marked processed. The scheduler polls every second. For multiple server replicas, add a distributed lock/atomic claim strategy before production.
- Worker-thread import writes MongoDB records directly; keep the MongoDB URI in `.env`, never commit secrets.
- This is an assessment starter project. Review field mappings, date formats, validation, timezone behavior, and import error reporting against the exact spreadsheet before submission.

## Suggested manual test
1. Start MongoDB and `npm run dev`.
2. Upload the provided CSV from the dashboard.
3. Search with a user's email.
4. Load user-wise aggregation.
5. Schedule a message a minute in the future and watch its status.
6. Inspect `/api/monitor/cpu`; test restart behavior only in a controlled environment.
# insurance-policy-assessment
Backend assessment project built using Node.js, Express.js, MongoDB, and Worker Threads, with CPU monitoring and scheduled message processing. React.js is used for the frontend dashboard to interact with and demonstrate the backend APIs.
