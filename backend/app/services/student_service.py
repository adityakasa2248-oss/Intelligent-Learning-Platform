"""Student portal data aggregation service."""
from app.services.assessment_service import get_cycle_progress
from app.services.question_service import build_concept_lookup, get_all_subjects, get_questions_for_subject
from app.utils.json_store import store


def get_student_subject_performance(student_id: str) -> list[dict]:
    subjects = get_all_subjects()
    attempts = [a for a in store.read("attempts.json", default=[]) if a["student_id"] == student_id]
    mastery = [m for m in store.read("mastery.json", default=[]) if m["student_id"] == student_id]

    results = []
    for subj in subjects:
        sid = subj["id"]
        s_attempts = [a for a in attempts if a["subject_id"] == sid]
        total_q = len(get_questions_for_subject(sid))
        attempted_count = len(s_attempts)
        correct_count = sum(1 for a in s_attempts if a["is_correct"])
        incorrect_count = attempted_count - correct_count
        accuracy = round((correct_count / attempted_count) * 100, 1) if attempted_count > 0 else 0.0
        topics_attempted = sorted({a["topic_name"] for a in s_attempts if a.get("topic_name")})
        concepts_attempted = sorted({a["concept_name"] for a in s_attempts if a.get("concept_name")})
        latest_date = max((a["timestamp"] for a in s_attempts), default=None)

        s_mastery = [m["mastery_probability"] for m in mastery if m["subject_id"] == sid]
        avg_mastery = round(sum(s_mastery) / len(s_mastery), 4) if s_mastery else 0.0

        results.append({
            "subject_id": sid,
            "subject_name": subj["name"],
            "code": subj["code"],
            "color": subj["color"],
            "attempted": attempted_count > 0,
            "questions_attempted": attempted_count,
            "correct_answers": correct_count,
            "incorrect_answers": incorrect_count,
            "accuracy": accuracy,
            "average_mastery": avg_mastery,
            "topics_attempted": topics_attempted,
            "concepts_attempted": concepts_attempted,
            "total_questions_in_bank": total_q,
            "cycle_progress": get_cycle_progress(student_id, sid),
            "latest_assessment_date": latest_date,
        })
    return results


def get_student_concept_mastery(student_id: str, subject_id: str | None = None) -> list[dict]:
    mastery_list = [
        m for m in store.read("mastery.json", default=[])
        if m["student_id"] == student_id and (subject_id is None or m["subject_id"] == subject_id)
    ]
    concept_lookup = build_concept_lookup()
    enriched = []
    for m in mastery_list:
        meta = concept_lookup.get(m["concept_id"], {})
        enriched.append({
            **m,
            "concept_name": meta.get("concept_name", m["concept_id"]),
            "subject_name": meta.get("subject_name", m["subject_id"]),
            "topic_name": meta.get("topic_name", ""),
            "grade_level": meta.get("grade_level", ""),
        })
    enriched.sort(key=lambda x: x["mastery_probability"])
    return enriched


def get_student_attempts(student_id: str, subject_id: str | None = None) -> list[dict]:
    attempts = [
        a for a in store.read("attempts.json", default=[])
        if a["student_id"] == student_id and (subject_id is None or a["subject_id"] == subject_id)
    ]
    attempts.sort(key=lambda x: x["timestamp"], reverse=True)
    return attempts


def get_student_assessment_history(student_id: str) -> list[dict]:
    assessments = [
        a for a in store.read("assessments.json", default=[])
        if a["student_id"] == student_id
    ]
    concept_lookup = build_concept_lookup()
    enriched = []
    for a in assessments:
        total = a["questions_attempted"]
        acc = round((a["correct_answers"] / total) * 100, 1) if total > 0 else 0.0
        concept_names = [concept_lookup.get(cid, {}).get("concept_name", cid) for cid in a.get("concepts_assessed", [])]
        enriched.append({
            **a,
            "accuracy": acc,
            "concept_names": concept_names,
        })
    enriched.sort(key=lambda x: x["started_at"], reverse=True)
    return enriched


def get_student_dashboard(student: dict) -> dict:
    sid = student["id"]
    attempts = get_student_attempts(sid)
    total_attempted = len(attempts)
    correct_count = sum(1 for a in attempts if a["is_correct"])
    incorrect_count = total_attempted - correct_count
    accuracy = round((correct_count / total_attempted) * 100, 1) if total_attempted > 0 else 0.0

    subject_progress = get_student_subject_performance(sid)
    concept_mastery = get_student_concept_mastery(sid)
    assessment_history = get_student_assessment_history(sid)

    # Progress trend over recent attempts (chronological)
    chrono = list(reversed(attempts[:30]))
    running_correct = 0
    progress_trend = []
    for idx, att in enumerate(chrono, start=1):
        if att["is_correct"]:
            running_correct += 1
        progress_trend.append({
            "attempt_index": idx,
            "accuracy": round((running_correct / idx) * 100, 1),
            "mastery_after": round(att["mastery_after"] * 100, 1),
            "subject": att["subject_name"],
            "timestamp": att["timestamp"],
        })

    return {
        "student": student,
        "summary": {
            "questions_attempted": total_attempted,
            "correct_answers": correct_count,
            "incorrect_answers": incorrect_count,
            "overall_accuracy": accuracy,
            "subjects_attempted": sum(1 for s in subject_progress if s["attempted"]),
            "concepts_practiced": len(concept_mastery),
            "average_mastery": round(
                (sum(c["mastery_probability"] for c in concept_mastery) / len(concept_mastery)) * 100, 1
            ) if concept_mastery else 0.0,
        },
        "subject_progress": subject_progress,
        "concept_mastery": concept_mastery,
        "recent_assessments": assessment_history[:8],
        "recent_attempts": attempts[:10],
        "progress_trend": progress_trend,
    }
