# CivicConnect

**A civic complaint platform that scores every complaint by priority and escalates it automatically when an officer misses the deadline.**

Citizens report problems such as water supply, roads, garbage, streetlights and electricity. Each complaint is routed to the right officer, ranked by a priority score, and pushed up the chain (ward officer, department head, admin) if nobody acts in time. Nothing gets lost, and every move is recorded.

**Live demo:** `<ADD LIVE LINK HERE>`  
**Demo video:** `<ADD LINK HERE (optional)>`

> Hosted on a free tier, so the first load can take 30-50 seconds while the server wakes up.

## Screenshots

| Citizen: file a complaint | Officer: priority queue | Admin: dashboard |
|---|---|---|
| `<screenshot>` | `<screenshot>` | `<screenshot>` |

## Why this project

In most cities a complaint goes into a register and stays there. The problems CivicConnect tackles:

- Complaints sit untouched with no deadline and no follow-up.
- The same pothole gets reported ten times, and ten tickets are created.
- Officers do not know which complaint to handle first.
- Nobody can see which area or department is slow.

## Features

- **Role-based access** for four roles: citizen, ward officer, department head and admin, each seeing only what they should.
- **Priority scoring** that ranks complaints and re-ranks them automatically as they age.
- **SLA-based auto-escalation** with a deadline per category and a shorter deadline at every level.
- **Duplicate detection**, so citizens can join an existing complaint instead of creating a new one.
- **Full complaint history**: every action (filed, started, escalated, resolved) is written to a timeline.
- **Image upload** with a complaint.
- **Reopen** a complaint if the fix did not hold.
- **Search, filters and pagination** by status, category, ward and keyword.
- **Admin dashboard** with city-wide stats and officer management.

## How the main logic works

### Priority score

Defined in `server/src/services/priority.js`.

```
score = category urgency x 10
      + extra reports x 6   (capped at 10 reports)
      + days pending x 4
      + escalation level x 15
```

The score is recalculated every 15 minutes, so old complaints rise in the queue on their own. A complaint that many citizens have joined, or one that has been escalated, naturally outranks a fresh one-off report.

### Auto-escalation

Defined in `server/src/services/escalation.js` and run on a schedule by `server/src/jobs/escalationJob.js` (node-cron).

Each category has its own deadline (for example water 48 h, electricity 24 h). If a complaint is still open when the deadline passes:

```mermaid
flowchart LR
    A[Complaint filed] --> B[Ward officer]
    B -- deadline missed --> C[Department head]
    C -- shorter deadline missed --> D[Admin]
```

Every move is written to the complaint history, and the new level also raises the priority score.

### Duplicate detection

Defined in `server/src/services/duplicates.js`. Before a complaint is saved, open complaints with the same category and ward from the last 45 days are compared using word overlap (Jaccard similarity). If a close match exists, the citizen can join it instead. Joining adds to the report count and therefore to the priority.

### Access rules

Defined in `server/src/services/access.js`.

| Role | What they can see and do |
|---|---|
| Citizen | Only complaints they filed or joined. Can reopen their own complaints. |
| Ward officer | Complaints in their department and ward. Can act while the complaint is at level 0. |
| Department head | Complaints in their department. Can act once the complaint has been escalated. |
| Admin | Everything, plus officer management and city-wide stats. |

## Architecture

```mermaid
flowchart TB
    UI[React + Vite client] -->|REST + JWT| API[Express API]
    API --> DB[(MongoDB)]
    API --> FILES[Image uploads]
    CRON[node-cron jobs] --> SVC[Priority + Escalation services]
    SVC --> DB
    API --> SVC
```

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React (Vite), React Router |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| Auth | JWT, role-based middleware |
| Scheduling | node-cron |
| Uploads | Multer-style upload middleware (disk storage) |

## Project structure

```
civicconnect/
├── client/
│   └── src/
│       ├── pages/         Login, Register, NewComplaint, MyComplaints, Complaint, Queue, Dashboard, Officers
│       ├── components/    Layout, ComplaintItem
│       ├── api.js         API client
│       └── auth.jsx       auth context
└── server/
    └── src/
        ├── models/        User, Complaint
        ├── routes/        auth, complaints, admin
        ├── services/      priority, escalation, duplicates, access
        ├── jobs/          escalationJob (scheduler)
        ├── middleware/    auth, validate, upload, error
        ├── utils/         AppError, constants
        ├── config/        db
        └── seed.js        demo data
```

## Run locally

```bash
# terminal 1: backend
cd server
cp .env.example .env      # set MONGO_URI and JWT_SECRET
npm install
npm run seed              # loads demo data
npm run dev

# terminal 2: frontend
cd client
npm install
npm run dev
```

Open http://localhost:5173

> **Warning:** `npm run seed` deletes all existing users and complaints before loading demo data. Never run it against a live database.

### Demo logins (after seeding)

| Role | Email | Password |
|---|---|---|
| Admin | admin@civic.test | admin123 |
| Citizen | nitya@civic.test | citizen123 |
| Ward officer (water, ward 3) | water3@civic.test | officer123 |
| Ward officer (road, ward 5) | road5@civic.test | officer123 |
| Department head (water) | head.water@civic.test | officer123 |

Other seeded officers follow the pattern `<department><ward>@civic.test` (ward officers) and `head.<department>@civic.test` (department heads), all with password `officer123`. The seed also back-dates some complaints and runs the escalation job once, so escalated complaints are already visible.

## API

| Method | Route | Who |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | public |
| GET | `/api/auth/me` | any logged-in user |
| GET | `/api/complaints` | any, scoped by role. Filters: `status`, `category`, `ward`, `q`, `sort`, `page` |
| POST | `/api/complaints/similar` | citizen |
| POST | `/api/complaints` | citizen (multipart, optional image) |
| GET | `/api/complaints/:id` | any with access |
| PATCH | `/api/complaints/:id/status` | officer, admin |
| POST | `/api/complaints/:id/reopen` | citizen |
| GET | `/api/admin/stats` | admin |
| GET, POST, DELETE | `/api/admin/officers` | admin |

## Deploying

- **Database:** MongoDB Atlas. Allow the API host in Network Access.
- **API:** Render or Railway. Set `MONGO_URI`, `JWT_SECRET` and `CLIENT_ORIGIN` (the frontend URL).
- **Client:** Vercel or Netlify. Either add a rewrite from `/api/*` to the API URL, or change the base URL in `client/src/api.js` to the full API URL.

On free hosting the server sleeps when idle, and the scheduled escalation job only runs while the server is awake. A free uptime pinger keeps it running.

## Known limitations and next steps

- Uploaded images are stored on disk. For production, use persistent storage or move them to Cloudinary or S3.
- Duplicate detection uses word overlap, which cannot catch complaints worded very differently. Text embeddings or location matching would improve it.
- Notifications (email or SMS when a complaint is escalated or resolved) are not built yet.
- Automated tests for the priority, escalation and duplicate-detection services are planned.

## Author

**Nitya Modi**: [GitHub](https://github.com/Nitya-Modi)
