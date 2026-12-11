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
   - Automatic service status reconciliation based on the highest-severity active incident affecting each service.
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
| `POST` | `/api/incidents` | Open a new incident and reconcile affected service statuses |
| `PUT` | `/api/incidents/:id` | Update incident metadata |
| `POST` | `/api/incidents/:id/updates` | Append a timeline update and transition incident status |
| `DELETE` | `/api/incidents/:id` | Delete an incident and reconcile affected service statuses |

---

## Setup & Installation

### Prerequisites
- **Node.js** v18+ (tested on Node v24.14.1)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/SanchitBhatiaa/CloudPulse.git
cd CloudPulse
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

## Application Screenshots

The following screenshots demonstrate the main CloudPulse application workflows.

### 1. Overview Dashboard
![CloudPulse Overview Dashboard](docs/screenshots/dashboard.png)

### 2. Service Creation Modal
![Service Creation Modal](docs/screenshots/service-modal.png)

### 3. Incident Timeline Drawer
![Incident Timeline Drawer](docs/screenshots/incident-timeline.png)

### 4. Analytics Dashboard
![CloudPulse Analytics](docs/screenshots/analytics.png)
---

## AI Development Experience (Code0 VS Code Extension)

Code0 was used in VS Code for five development and code-review activities. The activities included read-only architecture and quality reviews, followed by an implementation task. Code0 suggestions and changes were reviewed rather than accepted blindly.

Activity 1: Project Architecture Review

Task: Review the overall MERN application architecture, including React components and state/API flow, Express routes, controllers and middleware, Mongoose models, REST data flow, validation, error handling, and existing tests.

Code0 assistance: Performed a read-only review of the project structure and the interaction between frontend, backend, and database layers.

Independent verification: Inspected the relevant project folders and source files to understand how requests flow from the React frontend through Express controllers to MongoDB.

Outcome: Established an understanding of the existing architecture and identified areas requiring closer review. No source files were modified during this activity

### Activity 2: Backend Correctness, Security, and Data Integrity Review

- **Task:** Review backend controllers and middleware for correctness, validation, security concerns, and incident/service data consistency.
- **Code0 assistance:** Performed a read-only review and highlighted issues such as inconsistent service-status restoration, severity handling, non-atomic related database updates, malformed request handling, and potentially exposed internal error details. It also identified the absence of authentication and authorization.
- **Independent verification:** Reviewed the relevant Express controllers, route configuration, and error-handling middleware to understand the reported concerns.
- **Outcome:** Identified backend reliability and security improvements to consider. No source files were modified and no tests were executed during this review.

### Activity 3: MongoDB and Mongoose Schema Review

- **Task:** Review the Service and Incident Mongoose models for schema validation, relationships, indexes, query patterns, and data-integrity concerns.
- **Code0 assistance:** Performed a read-only schema review and identified possible inconsistencies between incident status, resolution timestamps, and service status. It also highlighted unbounded incident timelines, missing pagination, reference-cleanup concerns, and database transaction considerations.
- **Independent verification:** Inspected the Service and Incident model definitions, their fields, validation rules, indexes, and relationships.
- **Outcome:** Documented schema and data-integrity risks for future improvement. No source files were modified and no tests were executed during this review.

### Activity 4: Testing Strategy and Edge-Case Review

- **Task:** Review the existing backend integration tests and identify missing test scenarios for API workflows and edge cases.
- **Code0 assistance:** Reviewed `server/tests/api.test.js` and identified the existing Node.js test-runner setup using Supertest and MongoDB Memory Server. It highlighted gaps involving invalid inputs, overlapping incidents, incident updates, deletion and reference handling, missing IDs, and error responses. It also noted the absence of a frontend testing framework.
- **Independent verification:** Inspected the existing test file and confirmed the scope of the test setup and the areas requiring additional coverage.
- **Outcome:** Created a list of testing gaps to address. This activity was a static review only; tests were not executed as part of Activity 4 and no source files were modified.

### Activity 5: Incident-Driven Service Status Reconciliation

- **Task:** Implement consistent service-status reconciliation based on all active incidents affecting each service, including severity precedence and incident lifecycle changes.
- **Code0 assistance:** Code0 implemented a reconciliation helper in `server/src/controllers/incidentController.js`. It derives service status from the highest-severity active incident:
  - Critical → `major_outage`
  - High → `partial_outage`
  - Medium or low → `degraded`
  - No active incidents → `operational`

  Reconciliation was connected to incident creation, updates, timeline status changes, resolution, and deletion. When an incident's affected services change, both the previous and new service sets are reconciled. The `syncServiceStatus: false` option no longer bypasses reconciliation.

  Code0 also added regression coverage in `server/tests/api.test.js` for overlapping incidents, severity changes, moving incidents between services, deletion, resolution, and ignoring the synchronization opt-out.
- **Independent verification:** Reviewed the modified controller and test file in Code0's Git Tree, inspected the reconciliation helper and lifecycle wiring, and confirmed that the two intended files were committed and pushed to the GitHub repository.
- **Outcome:** The implementation was committed as `3216da5` (`Fix incident-driven service status reconciliation`) and pushed to the `main` branch. Code0 reported that `npm run test:server` passed with 5 tests and `npm run build:client` succeeded. These test and build results were reported by Code0; they should not be treated as independently rerun results.

### Summary

Five Code0 activities were completed: four read-only reviews and one implementation activity. The reviews helped identify architecture, backend, schema, and testing concerns. The implementation activity addressed incident-driven service-status consistency and added regression coverage. All changes were reviewed before being committed and pushed.
