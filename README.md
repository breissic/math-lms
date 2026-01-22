# Math LMS Prototype

A K-12 Learning Management System prototype focused on math education with AI-powered tutoring features.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | Python 3.12, Flask, SQLAlchemy |
| Database | SQLite |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| AI | Hugging Face Router API (OpenAI-compatible) |
| Auth | JWT tokens (localStorage) |

## Features

### Teacher

- Create and manage classes with unique join codes
- Create assignments by selecting math skills (problems auto-generated)
- View student roster with overall mastery progress
- Expand student rows to see:
  - Per-skill mastery breakdown
  - Recent submissions with problem, answer, and correctness
- Expand assignment rows to see class-wide per-problem performance
- AI-powered student performance summaries with recommendations

### Student

- Join classes using teacher-provided join codes
- View and complete assignments (one problem at a time)
- Immediate feedback with correct/incorrect status
- See updated skill mastery percentage after each submission
- AI-powered hints before answering
- AI-powered step-by-step explanations after incorrect answers
- Track progress across all math skills

### Math Skills (Procedurally Generated)

- Fraction Addition (like denominators)
- Fraction Addition (unlike denominators)
- Order of Operations (PEMDAS)
- Decimal Addition/Subtraction

## Database Schema

```
users
├── id, name, email, password_hash, role ('teacher'|'student')

classes
├── id, teacher_id, name, join_code

enrollments
├── id, class_id, student_id

skills
├── id, name, description

assignments
├── id, class_id, skill_id, title, created_at

problems
├── id, assignment_id, prompt, correct_answer

submissions
├── id, problem_id, student_id, answer, is_correct, created_at

student_skill_state
├── id, student_id, skill_id, mastery (0.0-1.0), updated_at
```

### Mastery Algorithm

- Correct answer: +0.08
- Wrong answer: -0.05
- Clamped to [0.0, 1.0]

## Running Locally

### Prerequisites

- Python 3.12+
- Node.js 18+
- uv (Python package manager)

### Backend Setup

```bash
# Install dependencies
uv sync

# Seed the database with demo data
PYTHONPATH=. uv run python backend/seed.py

# Start the backend server (runs on port 5000)
PYTHONPATH=. uv run python backend/app.py
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server (runs on port 5173)
npm run dev
```

### Environment Variables

For AI features, create a `.env` file in the project root:

```
HF_TOKEN=your-huggingface-token
HF_MODEL_ID=meta-llama/llama-3.1-8b-instruct
```

Without these, AI features will show placeholder responses.

## Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Teacher | teacher@demo.com | demo123 |
| Student | student1@demo.com | demo123 |
| Student | student2@demo.com | demo123 |

## API Endpoints

### Auth
- `POST /api/auth/login` - Login, returns JWT token
- `GET /api/auth/me` - Get current user

### Teacher
- `GET /api/teacher/classes` - List teacher's classes
- `POST /api/teacher/classes` - Create class
- `GET /api/teacher/classes/:id` - Get class with roster and assignments
- `POST /api/teacher/classes/:id/assignments` - Create assignment (auto-generates problems)
- `GET /api/teacher/assignments/:id` - Get assignment with per-problem stats
- `GET /api/teacher/students/:id` - Get student details with submissions
- `GET /api/teacher/skills` - List available skills

### Student
- `GET /api/student/assignments` - List assignments for enrolled classes
- `GET /api/student/assignments/:id` - Get assignment with problems
- `POST /api/student/problems/:id/submit` - Submit answer, returns correctness and new mastery
- `GET /api/student/progress` - Get mastery per skill
- `POST /api/student/join` - Join class by join code

### AI
- `POST /api/ai/hint` - Get hint for a problem
- `POST /api/ai/explain` - Get step-by-step explanation
- `POST /api/ai/student_summary` - Get AI summary of student performance
