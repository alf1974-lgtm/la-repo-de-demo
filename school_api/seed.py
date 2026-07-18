"""
seed.py – Populate the database with realistic demo data.

Run from the school_api/ directory:
    python seed.py

Safe to re-run: clears all rows before inserting.

Data created
------------
Departments : English, Math, Science, History
Courses     : 2 per department (8 total)
Semesters   : Fall 2026, Spring 2027
Teachers    : 4 (one per department)
Students    : 10
ClassSessions: 8 (one per course, alternating semesters)
Enrollments : each student enrolled in 4 sessions with a grade
"""

import sys
import os

# Make sure we can import from app/ when running as a script
sys.path.insert(0, os.path.dirname(__file__))

from app.database import SessionLocal, engine
from app.models import Base, User, UserRole, Department, Course, Semester, ClassSession, Enrollment

# ── Ensure tables exist ────────────────────────────────────────────────────
Base.metadata.create_all(bind=engine)

db = SessionLocal()

# ── Wipe existing data (order matters for FK constraints) ──────────────────
db.query(Enrollment).delete()
db.query(ClassSession).delete()
db.query(Semester).delete()
db.query(Course).delete()
db.query(Department).delete()
db.query(User).delete()
db.commit()

# ── Departments ────────────────────────────────────────────────────────────
dept_data = ["English", "Math", "Science", "History"]
departments = {name: Department(name=name) for name in dept_data}
db.add_all(departments.values())
db.commit()

# ── Courses (2 per department) ─────────────────────────────────────────────
courses_data = [
    # (title, code, department_name)
    ("Introduction to Literature",  "ENG101", "English"),
    ("Creative Writing",            "ENG201", "English"),
    ("Algebra I",                   "MTH101", "Math"),
    ("Calculus",                    "MTH201", "Math"),
    ("Biology",                     "SCI101", "Science"),
    ("Chemistry",                   "SCI201", "Science"),
    ("World History",               "HIS101", "History"),
    ("American History",            "HIS201", "History"),
]
courses = {}
for title, code, dept_name in courses_data:
    c = Course(title=title, code=code, department_id=departments[dept_name].id)
    db.add(c)
    courses[code] = c
db.commit()

# ── Semesters ──────────────────────────────────────────────────────────────
semesters_data = [
    ("Fall 2026",   2026, "Fall"),
    ("Spring 2027", 2027, "Spring"),
]
semesters = {}
for name, year, term in semesters_data:
    s = Semester(name=name, year=year, term=term)
    db.add(s)
    semesters[name] = s
db.commit()

# ── Teachers (one per department) ─────────────────────────────────────────
teachers_data = [
    ("Alice",   "Nguyen",    "alice.nguyen@school.edu",    UserRole.teacher),
    ("Bob",     "Martinez",  "bob.martinez@school.edu",    UserRole.teacher),
    ("Carol",   "Thompson",  "carol.thompson@school.edu",  UserRole.teacher),
    ("David",   "Kim",       "david.kim@school.edu",       UserRole.teacher),
]
teachers = []
for first, last, email, role in teachers_data:
    t = User(first_name=first, last_name=last, email=email, role=role)
    db.add(t)
    teachers.append(t)
db.commit()

# teacher assignments: dept → teacher
dept_teacher = {
    "English": teachers[0],
    "Math":    teachers[1],
    "Science": teachers[2],
    "History": teachers[3],
}

# ── Students ───────────────────────────────────────────────────────────────
students_data = [
    ("Emma",    "Wilson",    "emma.wilson@students.edu"),
    ("Liam",    "Johnson",   "liam.johnson@students.edu"),
    ("Olivia",  "Brown",     "olivia.brown@students.edu"),
    ("Noah",    "Davis",     "noah.davis@students.edu"),
    ("Ava",     "Miller",    "ava.miller@students.edu"),
    ("Ethan",   "Garcia",    "ethan.garcia@students.edu"),
    ("Sophia",  "Rodriguez", "sophia.rodriguez@students.edu"),
    ("Mason",   "Lee",       "mason.lee@students.edu"),
    ("Isabella","Walker",    "isabella.walker@students.edu"),
    ("James",   "Hall",      "james.hall@students.edu"),
]
students = []
for first, last, email in students_data:
    s = User(first_name=first, last_name=last, email=email, role=UserRole.student)
    db.add(s)
    students.append(s)
db.commit()

# ── Class Sessions ─────────────────────────────────────────────────────────
# Alternate semesters: even-index courses → Fall 2026, odd-index → Spring 2027
session_map = {}  # code → ClassSession
for i, (title, code, dept_name) in enumerate(courses_data):
    sem_name = "Fall 2026" if i % 2 == 0 else "Spring 2027"
    teacher  = dept_teacher[dept_name]
    cs = ClassSession(
        section="A",
        course_id=courses[code].id,
        semester_id=semesters[sem_name].id,
        teacher_id=teacher.id,
    )
    db.add(cs)
    session_map[code] = cs
db.commit()

# ── Enrollments ────────────────────────────────────────────────────────────
# Each student is enrolled in 4 class sessions (one per department).
# Grades cycle through a realistic distribution.
grade_pool = ["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D", "A"]

# One session per department for variety
sessions_per_dept = [
    session_map["ENG101"],
    session_map["MTH101"],
    session_map["SCI101"],
    session_map["HIS101"],
]

for s_idx, student in enumerate(students):
    for c_idx, cs in enumerate(sessions_per_dept):
        grade = grade_pool[(s_idx + c_idx) % len(grade_pool)]
        e = Enrollment(
            student_id=student.id,
            class_session_id=cs.id,
            grade=grade,
        )
        db.add(e)

# Also enroll the first 5 students in the second batch of sessions (201 courses)
sessions_201 = [
    session_map["ENG201"],
    session_map["MTH201"],
    session_map["SCI201"],
    session_map["HIS201"],
]
for s_idx, student in enumerate(students[:5]):
    for c_idx, cs in enumerate(sessions_201):
        grade = grade_pool[(s_idx * 2 + c_idx + 3) % len(grade_pool)]
        e = Enrollment(
            student_id=student.id,
            class_session_id=cs.id,
            grade=grade,
        )
        db.add(e)

db.commit()
db.close()

# ── Summary ────────────────────────────────────────────────────────────────
print("✅  Seed complete!")
print(f"   Departments  : {len(dept_data)}")
print(f"   Courses      : {len(courses_data)}")
print(f"   Semesters    : {len(semesters_data)}")
print(f"   Teachers     : {len(teachers_data)}")
print(f"   Students     : {len(students_data)}")
print(f"   ClassSessions: {len(session_map)}")
print()
print("Student IDs for quick testing:")
db2 = SessionLocal()
for u in db2.query(User).filter(User.role == UserRole.student).all():
    print(f"   id={u.id:>3}  {u.first_name} {u.last_name}  ({u.email})")
db2.close()
