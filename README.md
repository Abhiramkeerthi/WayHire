# WayHire — AI Recruitment Platform

Upload a resume, pick a target role, and get an ATS/job-match report, a 30-day learning
roadmap, a voice/text mock interview with AI feedback, and a downloadable PDF career report.

**Stack:** FastAPI (Python) backend · React + Vite frontend · Gemini for the AI parts.

## How it works

1. **Upload** a PDF resume (max 5 MB).
2. **Target** — role (required), company and job description (optional).
3. **Analysis** (`POST /api/analyze`): the PDF text and hyperlinks are extracted, Gemini parses
   the resume and lists the skills the role needs, GitHub / portfolio links are analysed to
   verify skills, a deterministic ATS score is computed and blended with the AI score, and
   Gemini writes the summary, recommendations, roadmap and interview questions.
4. **ATS report → Roadmap → Interview → Final report.** Interview answers (spoken via the
   browser's Web Speech API, or typed) are scored by `POST /api/interview/evaluate`; the final
   report can be exported with `POST /api/report/pdf`.

No database: the analysis lives in the browser (sessionStorage) for the current tab.

## Run it locally

### Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows   (macOS/Linux: source venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env         # macOS/Linux: cp .env.example .env  -> then add GEMINI_API_KEY
uvicorn app.main:app --reload --port 8000
```
API docs: http://localhost:8000/docs · health check: http://localhost:8000/health

### Frontend
```bash
cd frontend
npm install
copy .env.example .env         # optional; defaults to http://localhost:8000
npm run dev
```
Open http://localhost:5173

### Tests
```bash
cd backend && pytest           # API tests (AI + network mocked)
cd frontend && npm test        # page / flow tests
```

## Configuration (`backend/.env`)

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | **Required.** Get one at https://aistudio.google.com/apikey |
| `GEMINI_MODEL` | Model name, default `gemini-2.5-flash` |
| `GITHUB_TOKEN` | Optional, raises the GitHub API rate limit |
| `CORS_ORIGINS` | Comma separated allowed frontend origins |

## API

| Method | Path | Description |
|---|---|---|
| POST | `/api/analyze` | multipart: `file` (PDF), `target_role`, `company`, `job_description` |
| POST | `/api/interview/evaluate` | JSON: `question`, `answer`, `role`, `company` |
| POST | `/api/report/pdf` | JSON: `report`, `interview` → PDF |
| GET | `/health` | status + whether the AI key is configured |

## Windows quick start (PowerShell)

Use **Python 3.11-3.13** and **Node 20+**. Open two terminals.

**Terminal 1 - backend**
```powershell
cd backend
py -3.11 -m venv venv
venv\Scripts\Activate.ps1      # if blocked: Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
pip install -r requirements.txt
copy .env.example .env         # then open .env and paste your GEMINI_API_KEY
uvicorn app.main:app --reload --port 8000
```

**Terminal 2 - frontend**
```powershell
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. http://localhost:8000/health should show `"ai_configured": true`.

**Troubleshooting**
- "Cannot reach the WayHire backend": terminal 1 isn't running, or not on port 8000.
- 503 "GEMINI_API_KEY is not set": `.env` is missing the key; restart uvicorn after editing it.
- CORS error: add your frontend URL to `CORS_ORIGINS` in `backend/.env`.

## Accounts, Help & Support, themes

- **Sign In / Create Account** (`/login`): passwords are hashed with scrypt and stored in a local SQLite file
  (`backend/data/wayhire.db`, git-ignored). Accounts are optional - the analysis works without signing in.
- **Help & Support** (`/help`): FAQ with search, "how it works", and a contact form. Messages are saved in the same
  database. Read them any time with `python backend/scripts/show_support.py` (run from the repo root, venv active).
- **Light / dark mode**: the moon/sun button in the navbar. It remembers your choice and defaults to your system theme.
- Optional `SECRET_KEY` in `backend/.env` signs login sessions; if empty, one is generated into `backend/data/.secret`.
