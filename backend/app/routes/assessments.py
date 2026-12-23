"""Adaptive assessment and question-cycle routes."""
from fastapi import APIRouter, Depends
from app.schemas.assessment import StartAssessmentRequest, SubmitAnswerRequest
from app.services.assessment_service import (
    complete_assessment,
    get_assessment_result,
    get_cycle_progress,
    get_next_question_for_assessment,
    start_assessment,
    submit_answer,
)
from app.services.auth_service import require_student

router = APIRouter(prefix="/api/assessments", tags=["Assessments"])


@router.post("/start")
def start(payload: StartAssessmentRequest, student: dict = Depends(require_student)):
    return start_assessment(student["id"], payload.subject_id, payload.topic_id)


@router.get("/{assessment_id}/next-question")
def next_question(assessment_id: str, student: dict = Depends(require_student)):
    return get_next_question_for_assessment(student["id"], assessment_id)


@router.post("/submit-answer")
def submit(payload: SubmitAnswerRequest, student: dict = Depends(require_student)):
    return submit_answer(
        student_id=student["id"],
        assessment_id=payload.assessment_id,
        question_id=payload.question_id,
        selected_option=payload.selected_option,
        response_time_ms=payload.response_time_ms,
    )


@router.post("/{assessment_id}/complete")
def complete(assessment_id: str, student: dict = Depends(require_student)):
    return complete_assessment(student["id"], assessment_id)


@router.get("/{assessment_id}/result")
def result(assessment_id: str, student: dict = Depends(require_student)):
    return get_assessment_result(student["id"], assessment_id)


@router.get("/cycles/{subject_id}")
def cycle_progress(subject_id: str, student: dict = Depends(require_student)):
    return get_cycle_progress(student["id"], subject_id)
