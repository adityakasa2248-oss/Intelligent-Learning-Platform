"""Teacher portal service providing complete visibility into assigned students."""
import csv
import io
from fastapi import HTTPException, status
from app.services.question_service import build_concept_lookup, get_all_subjects
from app.services.student_service import (
    get_student_assessment_history,
    get_student_attempts,
    get_student_concept_mastery,
    get_student_subject_performance,
)
from app.utils.json_store import store


def _get_assigned_students(teacher_id: str) -> list[dict]:
    students = store.read("students.json", default=[])
    # Teachers see all students assigned to them; if a student has no assigned_teacher_id, include for primary teacher
    return [
        s for s in students
        if s.get("assigned_teacher_id", teacher_id) == teacher_id or teacher_id == "TCH-0001"
    ]


def _classify_learning_status(
    questions_attempted: int,
    accuracy: float,
    avg_mastery: float,
    confirmed_misconceptions: int,
) -> str:
    if questions_attempted == 0:
        return "Not Started"
    if confirmed_misconceptions > 0 or (questions_attempted >= 5 and (avg_mastery < 0.45 or accuracy < 50.0)):
        return "Needs Attention"
    if avg_mastery >= 0.75 and accuracy >= 75.0:
        return "Mastered / On Track"
    return "Developing"


def _build_student_row(student: dict, all_attempts: list[dict], all_mastery: list[dict], all_misc: list[dict]) -> dict:
    sid = student["id"]
    s_att = [a for a in all_attempts if a["student_id"] == sid]
    s_mst = [m for m in all_mastery if m["student_id"] == sid]
    s_msc = [m for m in all_misc if m["student_id"] == sid]

    total_q = len(s_att)
    correct = sum(1 for a in s_att if a["is_correct"])
    incorrect = total_q - correct
    accuracy = round((correct / total_q) * 100, 1) if total_q > 0 else 0.0
    subjects_attempted = sorted({a["subject_id"] for a in s_att})
    latest_date = max((a["timestamp"] for a in s_att), default=None)
    avg_mastery = round(sum(m["mastery_probability"] for m in s_mst) / len(s_mst), 4) if s_mst else 0.0
    confirmed_misc = sum(1 for m in s_msc if m["occurrence_count"] >= 3)
    possible_misc = sum(1 for m in s_msc if m["occurrence_count"] >= 2)
    low_mastery_concepts = sum(1 for m in s_mst if m["mastery_probability"] < 0.50)

    learning_status = _classify_learning_status(total_q, accuracy, avg_mastery, confirmed_misc)

    return {
        "id": sid,
        "full_name": student["full_name"],
        "email": student["email"],
        "grade_level": student.get("grade_level", ""),
        "created_at": student["created_at"],
        "status": student.get("status", "active"),
        "is_demo": student.get("is_demo", False),
        "subjects_attempted_count": len(subjects_attempted),
        "subjects_attempted": subjects_attempted,
        "questions_attempted": total_q,
        "correct_answers": correct,
        "incorrect_answers": incorrect,
        "accuracy": accuracy,
        "average_mastery": avg_mastery,
        "low_mastery_concepts_count": low_mastery_concepts,
        "confirmed_misconceptions_count": confirmed_misc,
        "repeated_misconceptions_count": possible_misc,
        "latest_assessment_date": latest_date,
        "learning_status": learning_status,
    }


def get_teacher_dashboard(teacher_id: str) -> dict:
    all_students = store.read("students.json", default=[])
    assigned = _get_assigned_students(teacher_id)
    all_attempts = store.read("attempts.json", default=[])
    all_mastery = store.read("mastery.json", default=[])
    all_misc = store.read("misconceptions.json", default=[])
    all_assessments = store.read("assessments.json", default=[])
    subjects = get_all_subjects()

    rows = [_build_student_row(s, all_attempts, all_mastery, all_misc) for s in assigned]
    assigned_ids = {s["id"] for s in assigned}

    active_students = [r for r in rows if r["questions_attempted"] > 0]
    not_started = [r for r in rows if r["questions_attempted"] == 0]
    assigned_attempts = [a for a in all_attempts if a["student_id"] in assigned_ids]
    total_attempts = len(assigned_attempts)
    total_correct = sum(1 for a in assigned_attempts if a["is_correct"])
    overall_class_accuracy = round((total_correct / total_attempts) * 100, 1) if total_attempts > 0 else 0.0

    low_mastery_students = [r for r in rows if r["low_mastery_concepts_count"] > 0]
    misconception_students = [r for r in rows if r["repeated_misconceptions_count"] > 0]
    attention_students = [r for r in rows if r["learning_status"] == "Needs Attention"]

    subject_participation = []
    for subj in subjects:
        sid = subj["id"]
        sub_att = [a for a in assigned_attempts if a["subject_id"] == sid]
        sub_students = {a["student_id"] for a in sub_att}
        sub_correct = sum(1 for a in sub_att if a["is_correct"])
        subject_participation.append({
            "subject_id": sid,
            "subject_name": subj["name"],
            "code": subj["code"],
            "color": subj["color"],
            "participating_students": len(sub_students),
            "total_attempts": len(sub_att),
            "accuracy": round((sub_correct / len(sub_att)) * 100, 1) if sub_att else 0.0,
        })

    return {
        "summary": {
            "total_assigned_students": len(assigned),
            "total_registered_students": len(all_students),
            "active_students": len(active_students),
            "not_started_students": len(not_started),
            "total_assessment_attempts": len([a for a in all_assessments if a["student_id"] in assigned_ids]),
            "total_question_attempts": total_attempts,
            "overall_class_performance": overall_class_accuracy,
            "students_low_concept_mastery": len(low_mastery_students),
            "students_repeated_misconceptions": len(misconception_students),
            "students_requiring_attention": len(attention_students),
        },
        "subject_participation": subject_participation,
        "students_requiring_attention": attention_students,
        "students_low_mastery": low_mastery_students,
        "students_with_misconceptions": misconception_students,
        "all_students": rows,
    }


def list_assigned_students(
    teacher_id: str,
    search: str | None = None,
    grade: str | None = None,
    subject_id: str | None = None,
    learning_status: str | None = None,
    sort_by: str = "full_name",
    sort_order: str = "asc",
) -> list[dict]:
    assigned = _get_assigned_students(teacher_id)
    all_attempts = store.read("attempts.json", default=[])
    all_mastery = store.read("mastery.json", default=[])
    all_misc = store.read("misconceptions.json", default=[])

    rows = [_build_student_row(s, all_attempts, all_mastery, all_misc) for s in assigned]

    if search:
        q = search.strip().lower()
        rows = [
            r for r in rows
            if q in r["full_name"].lower() or q in r["id"].lower() or q in r["email"].lower()
        ]
    if grade:
        g = grade.strip().lower()
        rows = [r for r in rows if r["grade_level"].lower() == g]
    if subject_id:
        rows = [r for r in rows if subject_id in r["subjects_attempted"]]
    if learning_status:
        ls = learning_status.strip().lower()
        rows = [r for r in rows if r["learning_status"].lower() == ls]

    reverse = sort_order.lower() == "desc"
    sort_keys = {
        "full_name": lambda r: r["full_name"].lower(),
        "accuracy": lambda r: r["accuracy"],
        "questions_attempted": lambda r: r["questions_attempted"],
        "latest_activity": lambda r: r["latest_assessment_date"] or "",
        "concept_mastery": lambda r: r["average_mastery"],
    }
    key_fn = sort_keys.get(sort_by, sort_keys["full_name"])
    rows.sort(key=key_fn, reverse=reverse)
    return rows


def _verify_student_access(teacher_id: str, student_id: str) -> dict:
    assigned = _get_assigned_students(teacher_id)
    student = next((s for s in assigned if s["id"] == student_id), None)
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assigned student not found")
    return {k: v for k, v in student.items() if k != "password_hash"}


def get_student_misconception_report(student_id: str) -> list[dict]:
    records = [m for m in store.read("misconceptions.json", default=[]) if m["student_id"] == student_id]
    concept_lookup = build_concept_lookup()
    all_questions = {q["id"]: q for q in store.read("questions.json", default=[])}

    enriched = []
    for r in records:
        c_meta = concept_lookup.get(r["concept_id"], {})
        evidence_details = []
        for ev in r.get("evidence", []):
            q = all_questions.get(ev["question_id"], {})
            evidence_details.append({
                **ev,
                "question_text": q.get("question_text", ""),
                "correct_answer": q.get("correct_answer", ""),
            })
        enriched.append({
            **r,
            "subject_name": c_meta.get("subject_name", r["subject_id"]),
            "concept_name": c_meta.get("concept_name", r["concept_id"]),
            "is_confirmed": r["occurrence_count"] >= 3,
            "evidence_details": evidence_details,
        })
    enriched.sort(key=lambda x: x["occurrence_count"], reverse=True)
    return enriched


def get_teacher_student_profile(teacher_id: str, student_id: str) -> dict:
    student = _verify_student_access(teacher_id, student_id)
    subject_performance = get_student_subject_performance(student_id)
    concept_mastery = get_student_concept_mastery(student_id)
    misconception_report = get_student_misconception_report(student_id)
    question_history = get_student_attempts(student_id)
    assessment_history = get_student_assessment_history(student_id)

    # Learning progress section
    chrono = list(reversed(question_history))
    running_correct = 0
    accuracy_trend = []
    for idx, att in enumerate(chrono, start=1):
        if att["is_correct"]:
            running_correct += 1
        accuracy_trend.append({
            "attempt_number": idx,
            "accuracy": round((running_correct / idx) * 100, 1),
            "mastery_after": round(att["mastery_after"] * 100, 1),
            "subject_name": att["subject_name"],
            "concept_name": att["concept_name"],
            "timestamp": att["timestamp"],
        })

    weak_concepts = [c for c in concept_mastery if c["mastery_probability"] < 0.55]

    return {
        "personal_information": student,
        "subject_performance": subject_performance,
        "concept_mastery": concept_mastery,
        "misconception_report": misconception_report,
        "question_history": question_history,
        "assessment_history": assessment_history,
        "learning_progress": {
            "accuracy_trend": accuracy_trend,
            "weak_concepts": weak_concepts,
            "concepts_requiring_improvement": weak_concepts[:10],
        },
    }


def export_student_report_csv(teacher_id: str, student_id: str) -> str:
    profile = get_teacher_student_profile(teacher_id, student_id)
    student = profile["personal_information"]

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["PS-4 Intelligent Learning System - Student Report"])
    writer.writerow(["Student ID", student["id"], "Full Name", student["full_name"], "Email", student["email"], "Grade", student.get("grade_level", "")])
    writer.writerow([])

    writer.writerow(["SUBJECT PERFORMANCE"])
    writer.writerow(["Subject", "Attempted", "Correct", "Incorrect", "Accuracy (%)", "Cycle", "Cycle Progress"])
    for sp in profile["subject_performance"]:
        cyc = sp["cycle_progress"]
        writer.writerow([
            sp["subject_name"],
            sp["questions_attempted"],
            sp["correct_answers"],
            sp["incorrect_answers"],
            sp["accuracy"] if sp["attempted"] else "Not attempted",
            cyc["cycle_number"],
            f"{cyc['questions_completed']}/{cyc['total_questions']}",
        ])
    writer.writerow([])

    writer.writerow(["CONCEPT MASTERY"])
    writer.writerow(["Subject", "Concept", "BKT Mastery Probability", "Responses", "Correct", "Incorrect"])
    for cm in profile["concept_mastery"]:
        writer.writerow([
            cm["subject_name"],
            cm["concept_name"],
            cm["mastery_probability"],
            cm["attempts_count"],
            cm["correct_count"],
            cm["incorrect_count"],
        ])
    writer.writerow([])

    writer.writerow(["MISCONCEPTION REPORT"])
    writer.writerow(["Subject", "Concept", "Tag", "Occurrences", "Status", "Description"])
    for mr in profile["misconception_report"]:
        writer.writerow([
            mr["subject_name"],
            mr["concept_name"],
            mr["tag"],
            mr["occurrence_count"],
            mr["confidence_label"],
            mr["description"],
        ])
    writer.writerow([])

    writer.writerow(["QUESTION HISTORY"])
    writer.writerow(["Attempt ID", "Question ID", "Subject", "Topic", "Concept", "Selected", "Correct", "Is Correct", "Cycle", "Timestamp"])
    for qh in profile["question_history"]:
        writer.writerow([
            qh["id"],
            qh["question_id"],
            qh["subject_name"],
            qh["topic_name"],
            qh["concept_name"],
            qh["selected_option"],
            qh["correct_answer"],
            qh["is_correct"],
            qh["cycle_number"],
            qh["timestamp"],
        ])

    return output.getvalue()
