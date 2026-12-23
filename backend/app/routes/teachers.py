"""Teacher portal routes providing comprehensive visibility into assigned students."""
from fastapi import APIRouter, Depends
from fastapi.responses import Response
from app.services.auth_service import require_teacher
from app.services.student_service import (
    get_student_assessment_history,
    get_student_attempts,
    get_student_concept_mastery,
    get_student_subject_performance,
)
from app.services.teacher_service import (
    _verify_student_access,
    export_student_report_csv,
    get_student_misconception_report,
    get_teacher_dashboard,
    get_teacher_student_profile,
    list_assigned_students,
)

router = APIRouter(prefix="/api/teachers", tags=["Teachers"])


@router.get("/dashboard")
def teacher_dashboard(teacher: dict = Depends(require_teacher)):
    return get_teacher_dashboard(teacher["id"])


@router.get("/students")
def assigned_students(
    search: str | None = None,
    grade: str | None = None,
    subject_id: str | None = None,
    learning_status: str | None = None,
    sort_by: str = "full_name",
    sort_order: str = "asc",
    teacher: dict = Depends(require_teacher),
):
    return list_assigned_students(
        teacher_id=teacher["id"],
        search=search,
        grade=grade,
        subject_id=subject_id,
        learning_status=learning_status,
        sort_by=sort_by,
        sort_order=sort_order,
    )


@router.get("/students/{student_id}")
def student_detail(student_id: str, teacher: dict = Depends(require_teacher)):
    return get_teacher_student_profile(teacher["id"], student_id)


@router.get("/students/{student_id}/subjects")
def student_subjects(student_id: str, teacher: dict = Depends(require_teacher)):
    _verify_student_access(teacher["id"], student_id)
    return get_student_subject_performance(student_id)


@router.get("/students/{student_id}/mastery")
def student_mastery(student_id: str, subject_id: str | None = None, teacher: dict = Depends(require_teacher)):
    _verify_student_access(teacher["id"], student_id)
    return get_student_concept_mastery(student_id, subject_id)


@router.get("/students/{student_id}/misconceptions")
def student_misconceptions(student_id: str, teacher: dict = Depends(require_teacher)):
    _verify_student_access(teacher["id"], student_id)
    return get_student_misconception_report(student_id)


@router.get("/students/{student_id}/attempts")
def student_attempts(student_id: str, subject_id: str | None = None, teacher: dict = Depends(require_teacher)):
    _verify_student_access(teacher["id"], student_id)
    return get_student_attempts(student_id, subject_id)


@router.get("/students/{student_id}/assessments")
def student_assessments(student_id: str, teacher: dict = Depends(require_teacher)):
    _verify_student_access(teacher["id"], student_id)
    return get_student_assessment_history(student_id)


@router.get("/students/{student_id}/export-csv")
def student_export_csv(student_id: str, teacher: dict = Depends(require_teacher)):
    csv_text = export_student_report_csv(teacher["id"], student_id)
    return Response(
        content=csv_text,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{student_id}_report.csv"'},
    )
