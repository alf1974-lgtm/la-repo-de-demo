"""
Student-facing routes.

GET /students/{student_id}          – student profile + enrollment list
GET /students/{student_id}/courses  – all class sessions the student is enrolled in
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import User, UserRole, Enrollment
from app.schemas import StudentDetailOut, StudentCourseOut

router = APIRouter(prefix="/students", tags=["Students"])


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _get_student_or_404(student_id: int, db: Session) -> User:
    user = db.query(User).filter(User.id == student_id, User.role == UserRole.student).first()
    if not user:
        raise HTTPException(status_code=404, detail=f"Student {student_id} not found.")
    return user


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@router.get(
    "/{student_id}",
    response_model=StudentDetailOut,
    summary="Get a student's profile and enrollment list",
)
def get_student(student_id: int, db: Session = Depends(get_db)):
    """
    Returns the student's personal information together with a list of
    their enrollments (class_session_id + grade).
    """
    student = (
        db.query(User)
        .options(joinedload(User.enrollments))
        .filter(User.id == student_id, User.role == UserRole.student)
        .first()
    )
    if not student:
        raise HTTPException(status_code=404, detail=f"Student {student_id} not found.")
    return student


@router.get(
    "/{student_id}/courses",
    response_model=list[StudentCourseOut],
    summary="Get all courses a student is enrolled in",
)
def get_student_courses(student_id: int, db: Session = Depends(get_db)):
    """
    Returns every class session the student is enrolled in, including
    course details, semester, teacher info, and the student's grade.
    """
    _get_student_or_404(student_id, db)

    enrollments = (
        db.query(Enrollment)
        .options(
            joinedload(Enrollment.class_session)
            .joinedload("course")
            .joinedload("department"),
            joinedload(Enrollment.class_session)
            .joinedload("semester"),
            joinedload(Enrollment.class_session)
            .joinedload("teacher"),
        )
        .filter(Enrollment.student_id == student_id)
        .all()
    )

    return [
        StudentCourseOut(
            enrollment_id=e.id,
            grade=e.grade,
            class_session=e.class_session,
        )
        for e in enrollments
    ]
