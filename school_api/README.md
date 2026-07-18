# School API 🎓

A **Python / FastAPI** REST API for a school management system.

## Data Model

```
departments  ──< courses ──< class_sessions >── semesters
                                  │
                              teacher (User)
                                  │
                           enrollments >── students (User)
                                  │
                                grade
```

| Model | Key fields |
|---|---|
| **User** | `id`, `first_name`, `last_name`, `email`, `role` (`student` \| `teacher`) |
| **Department** | `id`, `name` (English, Math, Science, History) |
| **Course** | `id`, `title`, `code`, `department_id` |
| **Semester** | `id`, `name`, `year`, `term` (Fall 2026, Spring 2027) |
| **ClassSession** | `id`, `section`, `course_id`, `semester_id`, `teacher_id` |
| **Enrollment** | `id`, `student_id`, `class_session_id`, `grade` |

---

## Quick Start

### Option A – Docker (recommended)

```bash
cd school_api
docker build -t school-api .
docker run -p 8000:8000 school-api
```

### Option B – Local Python

```bash
cd school_api
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt

python seed.py                   # create & populate school.db
uvicorn main:app --reload
```

The API will be available at **http://localhost:8000**.  
Interactive docs: **http://localhost:8000/docs**

---

## Seed Data

`seed.py` creates:

| Entity | Count | Examples |
|---|---|---|
| Departments | 4 | English, Math, Science, History |
| Courses | 8 | ENG101 Intro to Literature, MTH201 Calculus … |
| Semesters | 2 | Fall 2026, Spring 2027 |
| Teachers | 4 | Alice Nguyen, Bob Martinez … |
| Students | 10 | Emma Wilson (id=5), Liam Johnson (id=6) … |
| ClassSessions | 8 | One per course, alternating semesters |
| Enrollments | 60 | Each student in 4–8 sessions with a grade |

---

## API Endpoints

### Health

| Method | Path | Description |
|---|---|---|
| `GET` | `/` | Health check |

### Students

| Method | Path | Description |
|---|---|---|
| `GET` | `/students/{student_id}` | Student profile + enrollment list |
| `GET` | `/students/{student_id}/courses` | All class sessions with grades |

### Interactive Docs

Visit `/docs` (Swagger UI) or `/redoc` for full, auto-generated documentation.

---

## Example Requests

```bash
# Health check
curl http://localhost:8000/

# Get student profile (replace 1 with a real student id from seed output)
curl http://localhost:8000/students/1

# Get all courses for a student
curl http://localhost:8000/students/1/courses
```

### Sample response – `GET /students/1/courses`

```json
[
  {
    "enrollment_id": 1,
    "grade": "A",
    "class_session": {
      "id": 1,
      "section": "A",
      "course": {
        "id": 1,
        "title": "Introduction to Literature",
        "code": "ENG101",
        "department": { "id": 1, "name": "English" }
      },
      "semester": { "id": 1, "name": "Fall 2026", "year": 2026, "term": "Fall" },
      "teacher": {
        "id": 1,
        "first_name": "Alice",
        "last_name": "Nguyen",
        "email": "alice.nguyen@school.edu",
        "role": "teacher"
      }
    }
  }
]
```

---

## Project Structure

```
school_api/
├── main.py              # FastAPI app + router registration
├── seed.py              # Database seeder
├── requirements.txt
├── Dockerfile
└── app/
    ├── __init__.py
    ├── database.py      # SQLAlchemy engine + session + get_db()
    ├── models.py        # ORM models (User, Department, Course, …)
    ├── schemas.py       # Pydantic response schemas
    └── routers/
        ├── __init__.py
        └── students.py  # /students routes
```

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./school.db` | SQLAlchemy connection string |
