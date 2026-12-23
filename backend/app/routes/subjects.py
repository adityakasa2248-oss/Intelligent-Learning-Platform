"""Subject, topic, concept, and authorized question routes."""
from fastapi import APIRouter, Depends, HTTPException, status
from app.services.auth_service import get_current_user, require_teacher
from app.services.question_service import (
    get_all_questions,
    get_all_subjects,
    get_questions_for_subject,
    get_subject_by_id,
)

router = APIRouter(prefix="/api/subjects", tags=["Subjects"])


@router.get("")
def list_subjects(current_user: dict = Depends(get_current_user)):
    subjects = get_all_subjects()
    all_q = get_all_questions()
    result = []
    for subj in subjects:
        q_count = sum(1 for q in all_q if q["subject_id"] == subj["id"])
        topic_count = len(subj.get("topics", []))
        concept_count = sum(len(t.get("concepts", [])) for t in subj.get("topics", []))
        result.append({
            **subj,
            "question_count": q_count,
            "topic_count": topic_count,
            "concept_count": concept_count,
        })
    return result


@router.get("/{subject_id}/topics")
def get_subject_topics(subject_id: str, current_user: dict = Depends(get_current_user)):
    subj = get_subject_by_id(subject_id)
    if not subj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found")
    questions = get_questions_for_subject(subject_id)
    topics = []
    for t in subj.get("topics", []):
        t_q_count = sum(1 for q in questions if q["topic_id"] == t["id"])
        topics.append({**t, "question_count": t_q_count})
    return {"subject": {"id": subj["id"], "name": subj["name"], "code": subj["code"]}, "topics": topics}


@router.get("/{subject_id}/topics/{topic_id}/concepts")
def get_topic_concepts(subject_id: str, topic_id: str, current_user: dict = Depends(get_current_user)):
    subj = get_subject_by_id(subject_id)
    if not subj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found")
    topic = next((t for t in subj.get("topics", []) if t["id"] == topic_id), None)
    if not topic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topic not found")
    questions = get_questions_for_subject(subject_id, topic_id)
    concepts = []
    for c in topic.get("concepts", []):
        c_q_count = sum(1 for q in questions if q["concept_id"] == c["id"])
        concepts.append({**c, "question_count": c_q_count})
    return {"topic": topic, "concepts": concepts}


@router.get("/{subject_id}/concepts/{concept_id}/questions")
def get_concept_questions(subject_id: str, concept_id: str, current_user: dict = Depends(require_teacher)):
    questions = [
        q for q in get_questions_for_subject(subject_id)
        if q["concept_id"] == concept_id
    ]
    return {"subject_id": subject_id, "concept_id": concept_id, "questions": questions}
