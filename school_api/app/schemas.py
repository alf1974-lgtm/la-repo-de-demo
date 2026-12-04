"""
Pydantic schemas (request / response shapes).

Naming convention:
  <Model>Base   – shared fields
  <Model>Create – fields accepted on creation (POST body)
  <Model>Out    – fields returned to the client
"""

from __future__ import annotations
from typing import List, Optional
from pydantic import BaseModel, EmailStr, ConfigDict


# ---------------------------------------------------------------------------
# Department
# ---------------------------------------------------------------------------

class DepartmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


# ---------------------------------------------------------------------------
# Course
# ---------------------------------------------------------------------------

class CourseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    code: str
    department: DepartmentOut


# ---------------------------------------------------------------------------
# Semester
# ---------------------------------------------------------------------------

class SemesterOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    year: int
    term: str


# ---------------------------------------------------------------------------
# User (student / teacher)
# ---------------------------------------------------------------------------

class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    first_name: str
    last_name: str
    email: str
    role: str


# ---------------------------------------------------------------------------
# Enrollment (student's record inside a class session)
# ---------------------------------------------------------------------------

class EnrollmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    grade: Optional[str]
    class_session_id: int


# ---------------------------------------------------------------------------
# ClassSession
# ---------------------------------------------------------------------------

class ClassSessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    section: str
    course: CourseOut
    semester: SemesterOut
    teacher: UserOut


# ---------------------------------------------------------------------------
# Student-specific response shapes
# ---------------------------------------------------------------------------

class StudentCourseOut(BaseModel):
    """
    A student's view of a single class session they are enrolled in.
    Combines class-session info with their personal grade.
    """
    model_config = ConfigDict(from_attributes=True)

    enrollment_id: int
    grade: Optional[str]
    class_session: ClassSessionOut


class StudentDetailOut(BaseModel):
    """Full profile for a student, including all their enrollments."""
    model_config = ConfigDict(from_attributes=True)

    id: int
    first_name: str
    last_name: str
    email: str
    role: str
    enrollments: List[EnrollmentOut]
