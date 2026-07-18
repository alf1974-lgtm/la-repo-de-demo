"""
SQLAlchemy models for the School API.

Tables
------
users            – students and teachers
departments      – e.g. Math, English, Science, History
courses          – belong to a department
semesters        – e.g. Fall 2026, Spring 2027
class_sessions   – a course × semester pairing with one teacher
enrollments      – join table: student ↔ class_session (+ grade)
"""

from __future__ import annotations

from sqlalchemy import (
    Column,
    Enum,
    Float,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import DeclarativeBase, relationship
import enum


# ---------------------------------------------------------------------------
# Base
# ---------------------------------------------------------------------------

class Base(DeclarativeBase):
    pass


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------

class UserRole(str, enum.Enum):
    student = "student"
    teacher = "teacher"


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    role = Column(Enum(UserRole), nullable=False)

    # Relationships
    # As teacher: class sessions they teach
    taught_sessions = relationship(
        "ClassSession", back_populates="teacher", foreign_keys="ClassSession.teacher_id"
    )
    # As student: enrollments
    enrollments = relationship("Enrollment", back_populates="student")

    def __repr__(self) -> str:
        return f"<User id={self.id} {self.first_name} {self.last_name} ({self.role})>"


class Department(Base):
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)

    courses = relationship("Course", back_populates="department")

    def __repr__(self) -> str:
        return f"<Department id={self.id} name={self.name}>"


class Course(Base):
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    code = Column(String, unique=True, nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=False)

    department = relationship("Department", back_populates="courses")
    class_sessions = relationship("ClassSession", back_populates="course")

    def __repr__(self) -> str:
        return f"<Course id={self.id} code={self.code} title={self.title}>"


class Semester(Base):
    __tablename__ = "semesters"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)   # e.g. "Fall 2026"
    year = Column(Integer, nullable=False)
    term = Column(String, nullable=False)                # "Fall" | "Spring" | "Summer"

    class_sessions = relationship("ClassSession", back_populates="semester")

    def __repr__(self) -> str:
        return f"<Semester id={self.id} name={self.name}>"


class ClassSession(Base):
    """
    A specific offering of a Course in a Semester, taught by one teacher.
    Students are linked via the Enrollment join table.
    """
    __tablename__ = "class_sessions"

    id = Column(Integer, primary_key=True, index=True)
    section = Column(String, nullable=False, default="A")   # e.g. "A", "B"
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False)
    semester_id = Column(Integer, ForeignKey("semesters.id"), nullable=False)
    teacher_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    __table_args__ = (
        UniqueConstraint("course_id", "semester_id", "section", name="uq_session"),
    )

    course = relationship("Course", back_populates="class_sessions")
    semester = relationship("Semester", back_populates="class_sessions")
    teacher = relationship("User", back_populates="taught_sessions", foreign_keys=[teacher_id])
    enrollments = relationship("Enrollment", back_populates="class_session")

    def __repr__(self) -> str:
        return f"<ClassSession id={self.id} course_id={self.course_id} section={self.section}>"


class Enrollment(Base):
    """
    Join table between a student (User) and a ClassSession.
    Stores the student's grade for that session.
    """
    __tablename__ = "enrollments"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    class_session_id = Column(Integer, ForeignKey("class_sessions.id"), nullable=False)
    # Grade stored as a letter string, e.g. "A", "B+", "C-", or None if not yet graded
    grade = Column(String, nullable=True)

    __table_args__ = (
        UniqueConstraint("student_id", "class_session_id", name="uq_enrollment"),
    )

    student = relationship("User", back_populates="enrollments")
    class_session = relationship("ClassSession", back_populates="enrollments")

    def __repr__(self) -> str:
        return f"<Enrollment student_id={self.student_id} session_id={self.class_session_id} grade={self.grade}>"
