# EventHub — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Node.js, TypeScript, Express, SQLite (`better-sqlite3`), React, and Tailwind CSS**, following **Test-Driven Development (TDD)** and **SOLID** clean architecture principles.

---

## Architecture & Tech Stack

### Backend (`backend/`)
- **Runtime & Framework**: Node.js, TypeScript, Express.js
- **Database**: File-backed SQLite via `better-sqlite3` with WAL mode & foreign key enforcement (`users`, `events`, `bookings`)
- **Auth & Security**: `bcryptjs` password hashing + JWT (`jsonwebtoken`) bearer authentication + role-based access control (`user` / `admin`)
- **Validation**: `zod` schemas + centralized `AppError` hierarchy & error middleware
- **Architecture (SOLID)**:
  - **Repositories (`src/repositories/`)**: `IUserRepository`, `IEventRepository`, `IBookingRepository` interfaces decouple persistence from business logic.
  - **Services (`src/services/`)**: `AuthService`, `EventService`, `BookingService` encapsulate domain rules (unique event codes, atomic SQLite transactions for booking & cancellation, price snapshots, past-event guards).
  - **Controllers & Routes (`src/controllers/`, `src/routes/`)**: Thin HTTP handlers with strict input validation.
- **Testing**: Vitest + Supertest (`35` tests across `4` suites, `96.12%` statement coverage — see [TEST_REPORT.md](./TEST_REPORT.md)).

### Frontend (`frontend/`)
- **Framework**: React 19, TypeScript, Vite, React Router
- **Styling**: Tailwind CSS v4 + Lucide React icons
- **Features**:
  - Unified Sign In / Registration page with Quick Demo Access for Member & Admin accounts
  - Upcoming Events Dashboard with search (`q`), category pills, venue, price range, and date range filters
  - Interactive Ticket Booking modal with live total calculation and disabled states for Sold Out or Started events
  - **My Bookings** page with reservation stats, booking status badges, and pre-event cancellation
  - **Admin Console** for creating, editing, deleting events, viewing past events, and adding seats

---

## API Endpoints

### Auth
- `POST /api/auth/register` — Register a new user (`name`, `email`, `password`)
- `POST /api/auth/login` — Authenticate and receive a JWT token

### Events (JWT Protected)
- `GET /api/events` — List all upcoming events (`?includePast=true` supported for admins)
- `GET /api/events/search` — Search/filter by `q`, `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`
- `POST /api/events` — Create a new event *(Admin only)*
- `PUT /api/events/:id` — Update event details *(Admin only)*
- `DELETE /api/events/:id` — Delete an event *(Admin only)*

### Bookings & Seats (JWT Protected)
- `POST /api/events/:id/book` — Book tickets (`{ "tickets": 2 }`) inside an atomic DB transaction
- `POST /api/events/:id/add-seats` — Add seats to an event (`{ "seats": 50 }`) *(Admin only)*
- `GET /api/bookings/me` — Retrieve the logged-in user's bookings with event details
- `POST /api/bookings/:id/cancel` — Cancel own booking before event start and restore seats

---

## Local Setup & Running

### Prerequisites
- Node.js `v20+` (tested on `v24.5.0`)
- npm

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```
The API starts at `http://localhost:4001` and automatically initializes & seeds the SQLite database (`backend/data/events.db`) on first boot with sample events and demo accounts:
- **Admin Demo Account**: `admin@eventhub.com` / `Admin@123`
- **Member Demo Account**: `user@eventhub.com` / `User@123`

To run the backend test suite and coverage report:
```bash
cd backend
npm test
npm run test:coverage
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser. The Vite dev server proxies `/api/*` requests directly to `http://localhost:4001`.

To build the frontend for production:
```bash
cd frontend
npm run build
```

---

## Screenshots

### Authentication (Sign In / Register + Demo Access)
![Auth Login Screen](./docs/screenshots/auth-login.png)

### Events Dashboard & Search Filters
![Events Dashboard](./docs/screenshots/events-dashboard.png)

### Book Tickets Modal
![Book Tickets Modal](./docs/screenshots/book-tickets-modal.png)

### My Bookings & Cancellation
![My Bookings Page](./docs/screenshots/my-bookings.png)

### Admin Console (Create, Edit, Delete & Add Seats)
![Admin Console](./docs/screenshots/admin-console.png)

---

## My AI Usage

### AI Tools Used
- **Google Antigravity (Gemini)**: Used as an agentic AI engineering partner throughout the full development lifecycle—from architecture design and Red-Green-Refactor TDD implementation to React UI development, live browser verification, and documentation.

### How I Used AI
1. **Architecture & Schema Planning**: Collaborated with Antigravity to structure the backend into clean SOLID layers (Repositories, Services, Controllers, Middleware) backed by a file-based SQLite schema with transactional booking/cancellation guarantees.
2. **Test-Driven Development (Red-Green-Refactor)**: Instructed the AI to follow strict TDD—writing failing integration tests first (`[RED]`) for Authentication, Events CRUD/Search, and Bookings/Cancellation, verifying failures with Vitest + Supertest, implementing minimal passing code (`[GREEN]`), and extracting shared helpers (`[REFACTOR]`).
3. **Frontend Implementation**: Used Antigravity to scaffold the React + TypeScript + Tailwind CSS v4 SPA, including the search filter bar, booking quantity modal, My Bookings cancellation flow, and Admin inventory console.
4. **Live Browser Verification**: Used Antigravity's browser subagent to test the running application end-to-end across user and admin workflows, verify zero console/network errors, and capture screenshots of the live application.

### Reflection on AI Impact
Using an AI engineering assistant accelerated boilerplate setup, comprehensive edge-case test generation, and responsive Tailwind UI styling while allowing me to stay focused on business-rule correctness (such as atomic seat updates, price snapshots at booking time, unique event codes, and role-based authorization). Keeping strict Red-Green-Refactor commits and reviewing every generated test and SQL transaction ensured high confidence and clean code quality.

---

## Prompt History

Raw, unedited AI session transcripts are archived in the [`prompts/`](./prompts/) directory.
