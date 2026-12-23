"""Student portal routes (strictly scoped to current student)."""
from fastapi import APIRouter, Depends
from app.services.auth_service import require_student
from app.services.student_service import (
    get_student_assessment_history,
    get_student_attempts,
    get_student_concept_mastery,
    get_student_dashboard,
    get_student_subject_performance,
)

router = APIRouter(prefix="/api/students", tags=["Students"])


@router.get("/profile")
def student_profile(student: dict = Depends(require_student)):
    return {
        "student": student,
        "subject_participation": get_student_subject_performance(student["id"]),
        "assessment_history": get_student_assessment_history(student["id"]),
    }


@router.get("/dashboard")
def student_dashboard(student: dict = Depends(require_student)):
    return get_student_dashboard(student)


@router.get("/subjects")
def student_subjects(student: dict = Depends(require_student)):
    return get_student_subject_performance(student["id"])


@router.get("/progress")
def student_progress(student: dict = Depends(require_student)):
    dashboard = get_student_dashboard(student)
    return {
        "summary": dashboard["summary"],
        "subject_progress": dashboard["subject_progress"],
        "concept_mastery": dashboard["concept_mastery"],
        "progress_trend": dashboard["progress_trend"],
    }


@router.get("/mastery")
def student_mastery(subject_id: str | None = None, student: dict = Depends(require_student)):
    return get_student_concept_mastery(student["id"], subject_id)


@router.get("/attempts")
def student_attempts(subject_id: str | None = None, student: dict = Depends(require_student)):
    return get_student_attempts(student["id"], subject_id)


@router.get("/assessments")
def student_assessments(student: dict = Depends(require_student)):
    return get_student_assessment_history(student["id"])
