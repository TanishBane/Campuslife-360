# CampusLife 360

### A student life app for the NM Intent 2026 Business Plan Competition

[![CI](https://github.com/TanishBane/Campuslife-360/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/TanishBane/Campuslife-360/actions/workflows/ci.yml)
[![Stars](https://img.shields.io/github/stars/TanishBane/Campuslife-360?style=flat)](https://github.com/TanishBane/Campuslife-360/stargazers)
[![Forks](https://img.shields.io/github/forks/TanishBane/Campuslife-360?style=flat)](https://github.com/TanishBane/Campuslife-360/forks)
[![Last commit](https://img.shields.io/github/last-commit/TanishBane/Campuslife-360/main?style=flat)](https://github.com/TanishBane/Campuslife-360/commits/main)

CampusLife 360 brings everyday student tools into one mobile-friendly app: attendance tracking, shared expenses, UPI spending help, career tools, and internship listings.

This repository documents the team's project for **NM Intent 2026**. It contains a working prototype; it does not claim that the team has been selected, won an award, or validated a business model.

## At a glance

|            |                                                                                                        |
| ---------- | ------------------------------------------------------------------------------------------------------ |
| Event      | NM Intent 2026 Business Plan Competition                                                               |
| Organizer  | Intent, the Entrepreneurship Development Cell at Narsee Monjee College of Commerce & Economics, Mumbai |
| Team       | Tanish Bane, Rohan Panchal, Darshil Prajapati                                                          |
| Project    | CampusLife 360, a mobile-first student support app                                                     |
| Web app    | Next.js Progressive Web App (PWA)                                                                      |
| AI service | Python and FastAPI                                                                                     |

## The idea

Students often switch between separate tools to check attendance, settle shared bills, understand spending, prepare for jobs, and find internships. CampusLife 360 puts these tasks in one place, with clear limits on what its suggestions can and cannot prove.

The prototype focuses on five student needs:

1. **Smart Attendance** — Track classes, review timetable suggestions, see attendance percentages, and estimate how planned absences could affect attendance.
2. **Campus Split** — Split shared costs, calculate who should pay whom, and create UPI payment links or QR codes where supported.
3. **Smart UPI Coach** — Add expenses manually, import a CSV, or paste transaction SMS text. The app does not connect to a bank account.
4. **AI Career Lab** — Review a resume, improve resume bullets without inventing results, and practise interview questions.
5. **Verified InternHub** — Browse sample internship listings and see possible warning signs. Listings are not guaranteed to be safe or real.

## How it works

```mermaid
flowchart LR
  Browser["Student's browser or phone"] --> Web["Next.js PWA"]
  Web --> Routes["Next.js API routes"]
  Routes --> Data["Drizzle ORM + local SQLite"]
  Routes --> AI["Python FastAPI service"]
  Routes -. "optional AI features" .-> Gemini["Google Gemini API"]
```

- The **web app** displays the student tools and handles app requests.
- **Next.js API routes** connect the interface to the app's calculations and data.
- The **Python service** runs resume scoring, expense classification, and internship risk checks.
- **SQLite** is the local database by default. Gemini is optional; demo fallbacks are available without an API key.

## Tech stack and key dependencies

| Area                    | Technology                       | What it does                                               |
| ----------------------- | -------------------------------- | ---------------------------------------------------------- |
| Web framework           | Next.js 15, React 19, TypeScript | Builds the website, pages, and API routes with typed code. |
| Styling                 | Tailwind CSS 4                   | Applies responsive layout and visual styles.               |
| Motion                  | Framer Motion                    | Adds transitions and interaction feedback.                 |
| Installable app         | Serwist                          | Supports the Progressive Web App service worker.           |
| Forms and validation    | React Hook Form, Zod             | Collects form input and checks its shape.                  |
| Database                | Drizzle ORM, `@libsql/client`    | Reads and writes app data using typed database queries.    |
| Optional language model | `@google/genai`                  | Connects selected features to Gemini when configured.      |
| Python API              | FastAPI, Uvicorn, Pydantic       | Exposes and validates requests to the AI service.          |
| Python analysis         | scikit-learn, NumPy              | Runs text scoring and classification tasks.                |
| Document reading        | pypdf, python-docx               | Extracts text from PDF and Word resumes.                   |
| Tests                   | Vitest, Playwright, pytest       | Runs unit, browser, and Python service tests.              |
| Workspace tools         | pnpm, uv                         | Installs and runs the JavaScript and Python projects.      |

The full dependency lists are in [`web/package.json`](./web/package.json), [`package.json`](./package.json), and [`ai-service/pyproject.toml`](./ai-service/pyproject.toml). The lockfiles pin the resolved versions.

## Run it locally

### Requirements

- Node.js 20 or newer
- pnpm 10 or newer
- Python 3.12
- [uv](https://docs.astral.sh/uv/) for the Python service

### Start both services

In PowerShell:

```powershell
Copy-Item .env.example .env
pnpm install
pnpm dev
```

In macOS or Linux shells, use `cp .env.example .env` for the first command.

The first run may take a little longer while `uv` installs the Python dependencies.

| Service                 | Local address                                                |
| ----------------------- | ------------------------------------------------------------ |
| Web app                 | [http://localhost:3000](http://localhost:3000)               |
| Python AI service       | [http://127.0.0.1:8000](http://127.0.0.1:8000)               |
| AI service health check | [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health) |

No API key is needed for the local demo. Add `GEMINI_API_KEY` to `.env` only if you want to enable Gemini features. Keep real keys out of Git.

To run only the web app:

```bash
pnpm --filter web dev
```

## Useful commands

Run these from the repository root:

| Command                      | What it does                           |
| ---------------------------- | -------------------------------------- |
| `pnpm dev`                   | Starts the web app and Python service. |
| `pnpm typecheck`             | Checks TypeScript types.               |
| `pnpm lint`                  | Runs the web app linter.               |
| `pnpm test`                  | Runs the web unit tests.               |
| `pnpm --filter web test:e2e` | Runs Playwright browser tests.         |
| `pnpm test:ai`               | Runs Python service tests.             |
| `pnpm build`                 | Builds the production web app.         |

GitHub Actions runs the web checks and Python tests on pushes and pull requests.

## Data, AI, and safety notes

- Attendance percentages are calculated from attendance records and scheduled classes. Location suggestions use foreground location only while the app is open; they are not proof that someone attended a class.
- Timetable and transaction suggestions should be reviewed before they are saved.
- The app does not access bank or UPI accounts. Pasted transaction text is handled by the app's parser, which redacts account numbers and balances before storage.
- AI output can be wrong. Resume feedback should be checked, and the career tools do not guarantee hiring results.
- Internship risk flags are prompts to review a listing, not a safety guarantee.
- The default SQLite database is local. For a hosted deployment, configure a persistent database such as Supabase Postgres or Turso; serverless local files may not persist between runs.

## NM Intent event information

NM College describes Intent as its Entrepreneurship Development Cell and says its Business Plan Competition is held annually for college students. The college page also publishes prize figures of ₹25,000, ₹15,000, and ₹10,000 for the first three places. These figures may change, so confirm the current edition's rules with the organizer.

The public sources linked below do not state a verified 2026 registration deadline, event date, team-size limit, or submission format. Check the latest organizer posts before relying on any event logistics.

| Source                                                                                                 | What it confirms                                                                       |
| ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| [NM College: Intent Entrepreneurship Cell](https://nmcollege.in/centres-of-life/entrepreneurship-cell) | Organizer background, competition purpose, annual format, and published prize figures. |
| [Intent on LinkedIn](https://www.linkedin.com/school/nm-intent/)                                       | Intent's organization profile and entrepreneurship activities.                         |
| [Intent on Instagram](https://www.instagram.com/nmintent/)                                             | Organizer's Instagram account for announcements and updates.                           |
| [NM College: 2025–26 winners notice](<https://nmcollege.in/docs/notices/Intent%20Winners%20(2).pdf>)   | A past-cycle notice; it is not the 2026 schedule or rulebook.                          |

## Team and repositories

| Team member       | GitHub                                                           | Project repository                                                       |
| ----------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Tanish Bane       | [@TanishBane](https://github.com/TanishBane)                     | [Original repository](https://github.com/TanishBane/Campuslife-360)      |
| Rohan Panchal     | [@panchalrohan44](https://github.com/panchalrohan44)             | [Rohan's fork](https://github.com/panchalrohan44/Campuslife-360)         |
| Darshil Prajapati | [@darshilprajapati9136](https://github.com/darshilprajapati9136) | [Darshil's fork](https://github.com/darshilprajapati9136/Campuslife-360) |

## Deployment notes

- The web app can be deployed from the `web` workspace. Configure a persistent database for hosted use; the default local SQLite file is for development and demos.
- The Python service can be deployed separately using [`ai-service/Dockerfile`](./ai-service/Dockerfile) or the root [`render.yaml`](./render.yaml).
- The AI service may take time to wake up on free hosting tiers. The web app includes fallback behavior for unavailable AI service requests.

---

Built by Tanish Bane, Rohan Panchal, and Darshil Prajapati for the NM Intent 2026 Business Plan Competition.
