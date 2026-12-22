# Placement Tracker

A MERN app that keeps a student's placement season in one place: every application, its deadline, its current stage and its interview rounds.

**The problem.** During placement season, one student may be applying to dozens of companies through campus drives, referrals and job sites. Deadlines and interview slots end up spread over email, WhatsApp and spreadsheets, and are easy to miss.

![Dashboard](docs/screenshots/dashboard.png)

## Features

- Register and log in; each user sees only their own applications.
- Add, edit and delete applications with company, role, source, CTC, deadline, link and notes.
- Move an application through **Saved → Applied → Assessment → Interview → Offer → Accepted**, or to Rejected or Withdrawn. The server refuses invalid moves and records each change with its date.
- Add interview rounds with a date, notes and a result.
- Dashboard with counts per stage, upcoming rounds, and deadlines in the next 7 days.
- Search by company or role, filter by stage, and sort by last update, deadline or company.

| Application page | Form validation |
| --- | --- |
| ![Application page](docs/screenshots/application.png) | ![Form validation](docs/screenshots/form-validation.png) |

## Run it

You need **Node.js 22.12 or newer** (`node -v`). MongoDB does not need to be installed.

```bash
npm run setup     # installs packages for the root, server and client
npm run seed      # optional: adds a demo account with sample data
npm run dev       # starts the API and the website
```

Open http://localhost:5173. The demo login is `demo@example.com` / `demo12345`.

The first `seed` or `dev` downloads MongoDB 7, so it needs internet and can take a few minutes. Data is stored in `server/.data`. Run `seed` while `dev` is stopped.

**To use your own MongoDB or Atlas**, run `cp server/.env.example server/.env` and set `MONGODB_URI`. Set `JWT_SECRET` in the same file for anything other than local use.

## Technologies

| Layer | Used |
| --- | --- |
| Frontend | React 19, React Router, Vite, plain CSS |
| Backend | Node.js, Express 5, Zod (validation), JSON Web Tokens, bcrypt, Helmet, rate limiting on login |
| Database | MongoDB with Mongoose |
| Tests | Vitest, Supertest, mongodb-memory-server |

## Architecture

```
client/src
  api/          fetch wrapper: adds the token, turns failures into ApiError
  context/      who is logged in
  pages/        one component per screen
  components/   pipeline line, rounds, upcoming list, form field
server/src
  routes/       URL -> middleware -> controller
  middleware/   authentication, validation, error handling
  validators/   Zod schemas for every request
  controllers/  application logic
  models/       Mongoose schemas and indexes
  utils/        pipeline rules, AppError
```

A request goes through `route → requireAuth → validate → controller → model`. Any error thrown on the way reaches one error handler, which sends `{ message, fields }`; the form shows `fields` beside the matching inputs.

**Design decisions**

- **The pipeline is a state machine** in one file, `server/src/utils/pipeline.js`. The API sends `nextStatuses` with each application, so the React app does not repeat the rules.
- **Rounds and history are embedded** in the application document, because they are few and always read together with it.
- **Ownership is part of the query** (`{ _id, owner }`), so another user's record gives the same 404 as a missing one.
- **Deadlines are calendar days and rounds are exact moments.** Deadlines are stored and shown in UTC so the day never shifts; rounds are shown in the viewer's time zone.
- **Edits use Mongoose's optimistic concurrency**, so of two simultaneous edits to one application, the second gets a 409 instead of overwriting the first.

### API

All `/api/applications` routes need `Authorization: Bearer <token>`.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login` | Get a token |
| GET | `/api/auth/me` | Current user |
| GET | `/api/applications?status=&q=&sort=` | List |
| POST | `/api/applications` | Create |
| GET | `/api/applications/stats` | Dashboard numbers |
| GET, PATCH, DELETE | `/api/applications/:id` | Read, edit, delete |
| PATCH | `/api/applications/:id/status` | Move to another stage |
| POST | `/api/applications/:id/rounds` | Add a round |
| PATCH, DELETE | `/api/applications/:id/rounds/:roundId` | Edit or remove a round |

## Testing

```bash
npm test
```

21 API tests run against a real, temporary MongoDB. They cover registration and login, validation, access between users, allowed and blocked stage moves, rounds, search, sorting and dashboard numbers. There are no automated frontend tests.

## Known limitations

- No reminders by email or notification.
- The list is not paginated.
- A stage move cannot be undone.
- The token is kept in `localStorage`, which a cross-site scripting bug could read. An httpOnly cookie would be safer.
- The "due this week" list uses the UTC date, so in India it moves to the new day at 5:30 am.
- There is no password reset.

## Code0 usage

<!-- TODO before submitting: replace this section with 3 to 5 things you really did with Code0. Delete this comment. -->

| # | Activity | How Code0 helped | What I verified myself | Outcome |
| --- | --- | --- | --- | --- |
| 1 | TODO | TODO | TODO | TODO |
| 2 | TODO | TODO | TODO | TODO |
| 3 | TODO | TODO | TODO | TODO |
