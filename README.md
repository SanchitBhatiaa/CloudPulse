# CloudPulse — Incident & Service Status Tracker

**CloudPulse** is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) observability and incident management application built for engineering teams to monitor cloud services, track outages, publish real-time incident timeline updates, and analyze SLA uptime and Mean Time to Resolve (MTTR).

---

## Problem Statement

Modern cloud teams operate multiple interdependent services (API gateways, compute fleets, managed databases, identity providers, and object storage). Without a unified operational dashboard, responders struggle to communicate service degradation clearly, maintain a chronological audit trail of incident mitigation steps, and track resolution times across teams.

CloudPulse solves this by providing a centralized **Service Health Registry** and **Incident Lifecycle Tracker** backed by MongoDB and RESTful Express APIs.

---

## Core Features & User Workflows

1. **System Health Overview & KPIs**
   - Global system status banner (`All Systems Operational`, `Degraded Performance`, `Partial Outage`, `Major Outage`, `Maintenance`).
   - Live KPI cards for **Average SLA Uptime**, **Operational Services Count**, **Active Incidents**, and **Mean Time to Resolve (MTTR)**.
2. **Monitored Service Management (CRUD + Health Check)**
   - Create, edit, and delete cloud services with validation for endpoint URLs, regions, uptime percentage (`0–100%`), latency (`ms`), and category (`API`, `Compute`, `Storage`, `Database`, `Authentication`, `Networking`).
   - Filter services by status, category, or search query.
   - Trigger quick health check timestamps (`Record Check`) and enforce referential integrity (prevents deleting a service that is the sole dependency on an active incident).
3. **Incident Lifecycle & Timeline Updates**
   - Report incidents linked to one or more affected services with severity levels (`low`, `medium`, `high`, `critical`).
   - Optional automatic service status synchronization when opening or resolving an incident.
   - Interactive **Incident Detail Drawer** to publish chronological timeline updates across stages (`investigating` → `identified` → `monitoring` → `resolved`) with automatic `resolvedAt` timestamping and duration tracking.
4. **Reliability Analytics**
   - Visual breakdowns of incidents by severity and lifecycle stage, plus per-service SLA uptime comparisons.
5. **Validation, Error Handling & Automated Tests**
   - Centralized Express error middleware handling Mongoose `ValidationError`, `CastError`, duplicate keys (`409`), malformed JSON (`400`), and missing resources (`404`).
   - Automated backend integration tests using `node:test`, `supertest`, and `mongodb-memory-server`.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, Lucide React, Custom CSS Variables |
| **Backend** | Node.js, Express.js, Helmet, CORS, Morgan |
| **Database** | MongoDB, Mongoose ODM |
| **Testing** | Node.js Test Runner (`node:test`), Supertest, MongoDB Memory Server |

---

## Application Architecture

```mermaid
flowchart LR
    UI["React SPA (Vite :5173)"] -->|"/api/* (REST JSON)"| API["Express.js Server (:5000)"]
    API -->|"Mongoose ODM"| DB[("MongoDB (:27017/cloudpulse)")]
```

### Project Structure

```text
MERN/
├── package.json                     # Root convenience scripts
├── server/
│   ├── .env.example                 # Environment variable template
│   ├── package.json
│   ├── src/
│   │   ├── app.js                   # Express app factory (middleware + routes)
│   │   ├── server.js                # DB connection & HTTP server entrypoint
│   │   ├── config/
│   │   │   ├── db.js                # Mongoose connect/disconnect helpers
│   │   │   └── env.js               # Environment configuration
│   │   ├── controllers/
│   │   │   ├── dashboardController.js
│   │   │   ├── incidentController.js
│   │   │   └── serviceController.js
│   │   ├── middleware/
│   │   │   ├── asyncHandler.js
│   │   │   ├── errorHandler.js      # Centralized 400/404/409/500 error formatting
│   │   │   └── validateObjectId.js
│   │   ├── models/
│   │   │   ├── Incident.js          # Incident schema + timeline subdocuments
│   │   │   └── Service.js           # Service schema + unique case-insensitive index
│   │   ├── routes/
│   │   │   ├── dashboardRoutes.js
│   │   │   ├── incidentRoutes.js
│   │   │   └── serviceRoutes.js
│   │   ├── seed/
│   │   │   └── seedData.js          # Populates 6 sample services & 3 incidents
│   │   └── utils/
│   │       └── ApiError.js
│   └── tests/
│       └── api.test.js              # Integration tests for API + MongoDB workflows
└── client/
    ├── index.html
    ├── vite.config.js               # Proxies /api to http://localhost:5000
    ├── package.json
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── api/client.js            # Fetch wrapper with structured error parsing
        ├── components/
        │   ├── AnalyticsPanel.jsx
        │   ├── ConfirmModal.jsx
        │   ├── IncidentDetailDrawer.jsx
        │   ├── IncidentList.jsx
        │   ├── IncidentModal.jsx
        │   ├── KpiCards.jsx
        │   ├── ServiceGrid.jsx
        │   ├── ServiceModal.jsx
        │   ├── Sidebar.jsx
        │   └── StatusBanner.jsx
        ├── styles/index.css
        └── utils/statusMeta.js
```

### REST API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | API and MongoDB connection health check |
| `GET` | `/api/dashboard/summary` | Overall system status, SLA averages, MTTR, and breakdowns |
| `GET` | `/api/services` | List services (supports `?status=`, `?category=`, `?search=`) |
| `GET` | `/api/services/:id` | Get service details and related incidents |
| `POST` | `/api/services` | Create a new monitored service |
| `PUT` | `/api/services/:id` | Update a service |
| `POST` | `/api/services/:id/check` | Record a health check timestamp / latency update |
| `DELETE` | `/api/services/:id` | Delete a service (blocked if sole dependency on an active incident) |
| `GET` | `/api/incidents` | List incidents (supports `?status=`, `?severity=`, `?serviceId=`, `?search=`) |
| `GET` | `/api/incidents/:id` | Get incident details with populated affected services |
| `POST` | `/api/incidents` | Open a new incident (optionally syncs affected service status) |
| `PUT` | `/api/incidents/:id` | Update incident metadata |
| `POST` | `/api/incidents/:id/updates` | Append a timeline update and transition incident status |
| `DELETE` | `/api/incidents/:id` | Delete an incident and restore cleared services |

---

## Setup & Installation

### Prerequisites
- **Node.js** v18+ (tested on Node v24.14.1)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

### 1. Clone & Install Dependencies

```bash
git clone <your-repo-url>
cd MERN
npm run install:all
```

### 2. Configure Environment Variables

Copy `server/.env.example` to `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/cloudpulse
CLIENT_URL=http://localhost:5173
```

### 3. Seed Sample Data (Optional, Recommended)

```bash
npm run seed
```

---

## Running the Application

Open two terminals in the project root:

**Terminal 1 — Start Backend API (`http://localhost:5000`):**
```bash
npm run dev:server
```

**Terminal 2 — Start React Frontend (`http://localhost:5173`):**
```bash
npm run dev:client
```

Then open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Testing & Verification

Run the automated backend API integration test suite:

```bash
npm run test:server
```

Build the production frontend bundle to verify compilation:

```bash
npm run build:client
```

### Known Limitations
- **No user authentication / RBAC**: Responder names are entered directly on incident updates rather than backed by JWT user accounts.
- **Manual / simulated service checks**: The `Record Check` action records a latency/timestamp update on the server rather than issuing outbound HTTP probes to arbitrary external URLs (which avoids SSRF risks in an unauthenticated demo).
- **No WebSocket push**: Dashboard data refreshes on actions and via the manual `Refresh` button rather than real-time Socket.io broadcasts.

---

## Screenshots / Demonstration

> *Add 2–3 screenshots or a short Loom/screen-recording link here showing the Overview Dashboard, Service Creation Modal, and Incident Timeline Drawer in action.*

---

## AI Development Experience (Code0 VS Code Extension)

> **Note before submitting:** Open this repository in VS Code with the [Code0 Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) installed, perform 3–5 real development/review/debugging/testing activities with Code0, verify every suggestion yourself, and replace the placeholders below with your actual observations.

### Activity 1: Architecture & Schema Design Review
- **How Code0 helped:** *(Describe the prompt/task you ran with Code0 on `server/src/models/`)*
- **What I independently verified:** *(Describe what you checked in Mongoose indexes, validations, and virtual fields)*
- **Final outcome:** *(Describe the resulting code/decision)*

### Activity 2: API Error Handling & Validation
- **How Code0 helped:** *(Describe how Code0 assisted with `errorHandler.js` or controller validation)*
- **What I independently verified:** *(Describe the invalid payloads / ObjectId cases you tested)*
- **Final outcome:** *(Describe the outcome)*

### Activity 3: React State & Component Workflow
- **How Code0 helped:** *(Describe how Code0 helped review/refine `App.jsx` or `IncidentDetailDrawer.jsx`)*
- **What I independently verified:** *(Describe UI flows tested in the browser)*
- **Final outcome:** *(Describe the outcome)*

### Activity 4: Integration Testing & Edge Cases
- **How Code0 helped:** *(Describe how Code0 assisted with `server/tests/api.test.js`)*
- **What I independently verified:** *(Describe running `npm run test:server` and checking assertions)*
- **Final outcome:** *(Describe the outcome)*
