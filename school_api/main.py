"""
FastAPI application entry point.
"""

from fastapi import FastAPI

from app.database import engine
from app.models import Base
from app.routers import students

# Create all tables on startup (idempotent)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="School API",
    description=(
        "A simple school management API with users (students & teachers), "
        "departments, courses, semesters, and class sessions."
    ),
    version="1.0.0",
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(students.router)


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------
@app.get("/", tags=["Health"])
def root():
    return {"status": "ok", "message": "School API is running 🎓"}
