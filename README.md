# CivicConnect

Citizens report civic problems (water, roads, garbage, streetlights, electricity). Complaints are routed to the right officer, scored by priority, and escalated automatically when a deadline is missed.

Stack: React (Vite), Node, Express, MongoDB (Mongoose), JWT, node-cron.

## How the main logic works

**Priority score** (`server/src/services/priority.js`)
`category urgency x 10 + extra reports x 6 (max 10) + days pending x 4 + escalation level x 15`
The score is recalculated every 15 minutes, so old complaints rise in the queue on their own.

**Escalation** (`server/src/services/escalation.js`, run by `jobs/escalationJob.js`)
Each category has a deadline (water 48h, electricity 24h, and so on). If a complaint is still open when the deadline passes, it moves from ward officer to department head to admin, with a shorter deadline at each step. Every move is written to the complaint history.

**Duplicate detection** (`server/src/services/duplicates.js`)
Before a complaint is saved, open complaints with the same category and ward from the last 45 days are compared using word overlap (Jaccard similarity). The citizen can join an existing complaint, which adds to its report count and priority.

**Access rules** (`server/src/services/access.js`)
- Citizen: only complaints they filed or joined
- Ward officer: their department and ward, can act while the complaint is at level 0
- Department head: their department, can act once the complaint has been escalated
- Admin: everything

## Run locally

```bash
# terminal 1
cd server
cp .env.example .env      # set MONGO_URI and JWT_SECRET
npm install
npm run seed              # demo data
npm run dev

# terminal 2
cd client
npm install
npm run dev
```

Open http://localhost:5173

Demo logins after seeding:

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@civic.test | admin123 |
| Citizen | nitya@civic.test | citizen123 |
| Ward officer (water, ward 3) | water3@civic.test | officer123 |
| Department head (water) | head.water@civic.test | officer123 |

## API

| Method | Route | Who |
| --- | --- | --- |
| POST | /api/auth/register, /api/auth/login | public |
| GET | /api/auth/me | any |
| GET | /api/complaints | any, scoped by role. Filters: status, category, ward, q, sort, page |
| POST | /api/complaints/similar | citizen |
| POST | /api/complaints | citizen (multipart, optional image) |
| GET | /api/complaints/:id | any with access |
| PATCH | /api/complaints/:id/status | officer, admin |
| POST | /api/complaints/:id/reopen | citizen |
| GET | /api/admin/stats | admin |
| GET, POST, DELETE | /api/admin/officers | admin |

## Deploying

- Database: MongoDB Atlas
- API: Render or Railway. Set `MONGO_URI`, `JWT_SECRET`, `CLIENT_ORIGIN`. Uploaded images are stored on disk, so use a persistent disk or move them to Cloudinary for production.
- Client: Vercel or Netlify. Add a rewrite from `/api/*` to the API URL, or change `base` in `client/src/api.js` to the full API URL.
