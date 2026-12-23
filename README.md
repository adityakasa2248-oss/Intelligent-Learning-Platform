# PS-4 Intelligent Learning System

An adaptive, concept-level learning and diagnostic assessment platform built with **React + Tailwind CSS + Recharts** and **Python + FastAPI + Local JSON Storage**.

## Project Purpose

Traditional assessments evaluate students using total marks, hiding conceptual gaps. **PS-4 Intelligent Learning System** tracks mastery at the **individual concept level** across five subjects (**Computer Science, English, Mathematics, Science, and Social Studies — 542 MCQ questions total**), using:

- **Bayesian Knowledge Tracing (BKT)** for per-student, per-concept mastery estimation.
- **Response Prediction** (`P(correct) = P(L)(1 - P(S)) + (1 - P(L))P(G)`).
- **Expected Information Gain (EIG)** to select the most informative next question.
- **Misconception Detection** on distractor options, distinguishing isolated errors from repeated patterns.
- **Strict No-Repetition Question Cycles** per student and subject with automatic cycle restarts.
- **Comprehensive Teacher Portal** with full student visibility, side-by-side comparison, and CSV export.

---

## Project Structure

```text
PS4-Intelligent-Learning-System/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── seed_demo.py
│   │   ├── utils/json_store.py
│   │   ├── schemas/
│   │   ├── intelligence/
│   │   │   ├── bkt.py
│   │   │   ├── prediction.py
│   │   │   ├── eig.py
│   │   │   ├── misconception.py
│   │   │   └── adaptive_engine.py
│   │   ├── services/
│   │   ├── routes/
│   │   └── data/
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── .gitignore
└── README.md
```

---

## VS Code Local Setup & Startup

### 1. Backend (FastAPI)

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
# If creating venv for the first time:
# python -m venv .venv
# .\.venv\Scripts\pip install -r requirements.txt

uvicorn app.main:app --reload --port 8000
```

- Backend API: `http://localhost:8000`
- Interactive Swagger Docs: `http://localhost:8000/docs`

### 2. Frontend (React + Vite)

Open a second terminal in VS Code:

```powershell
cd frontend
npm install
npm run dev
```

- Frontend UI: `http://localhost:5173`

### 3. Run Automated Tests

```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

---

## Demo Accounts & Teacher Setup

On first startup (when `students.json` / `teachers.json` are empty), `seed_demo.py` creates clearly flagged demo accounts (`is_demo: true`):

- **Teacher**: `teacher@ps4.edu` / `Teacher@123`
- **Student 1 (Aarav)**: `aarav@ps4.edu` / `Student@123`
- **Student 2 (Diya)**: `diya@ps4.edu` / `Student@123`
- **Student 3 (Rohan - Not Started)**: `rohan@ps4.edu` / `Student@123`

To register a new teacher account via the UI (`/register/teacher`), use the setup code configured in `backend/.env` (default in `.env.example`: `PS4-TEACHER-2026`).

---

## Known Limitations

- **Local Academic Prototype**: Data is persisted in local JSON files with per-file locks and atomic writes (`os.replace`). While safe for single-node local demos, JSON file storage is **not** intended for high-concurrency multi-user production deployments.
