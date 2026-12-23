"""Assessment session management, strict no-repetition cycles, and adaptive loop."""
from datetime import datetime, timezone
from fastapi import HTTPException, status
from app.intelligence.adaptive_engine import select_next_adaptive_question
from app.intelligence.bkt import get_bkt_params, update_mastery
from app.intelligence.misconception import record_misconception_event
from app.services.question_service import (
    build_concept_lookup,
    get_question_by_id,
    get_questions_for_subject,
    get_subject_by_id,
)
from app.utils.json_store import store


def _get_or_create_cycle(cycles: list[dict], student_id: str, subject_id: str, total_questions: int) -> dict:
    cycle = next(
        (c for c in cycles if c["student_id"] == student_id and c["subject_id"] == subject_id),
        None,
    )
    if cycle is None:
        cycle = {
            "id": f"CYC-{student_id}-{subject_id}",
            "student_id": student_id,
            "subject_id": subject_id,
            "cycle_number": 1,
            "attempted_question_ids": [],
            "total_questions_in_subject": total_questions,
            "completed_cycles": 0,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
        cycles.append(cycle)
    else:
        cycle["total_questions_in_subject"] = total_questions
    return cycle


def get_cycle_progress(student_id: str, subject_id: str) -> dict:
    subject_questions = get_questions_for_subject(subject_id)
    total = len(subject_questions)
    cycles = store.read("cycles.json", default=[])
    cycle = next(
        (c for c in cycles if c["student_id"] == student_id and c["subject_id"] == subject_id),
        None,
    )
    attempted_count = len(cycle["attempted_question_ids"]) if cycle else 0
    cycle_num = cycle["cycle_number"] if cycle else 1
    return {
        "student_id": student_id,
        "subject_id": subject_id,
        "cycle_number": cycle_num,
        "questions_completed": attempted_count,
        "total_questions": total,
        "remaining_questions": max(0, total - attempted_count),
        "completed_cycles": cycle.get("completed_cycles", 0) if cycle else 0,
    }


def _get_student_concept_mastery_map(student_id: str, subject_id: str) -> dict[str, dict]:
    mastery_records = store.read("mastery.json", default=[])
    return {
        m["concept_id"]: m
        for m in mastery_records
        if m["student_id"] == student_id and m["subject_id"] == subject_id
    }


def start_assessment(student_id: str, subject_id: str, topic_id: str | None = None) -> dict:
    subject = get_subject_by_id(subject_id)
    if not subject:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found")

    if topic_id:
        valid_topics = {t["id"] for t in subject.get("topics", [])}
        if topic_id not in valid_topics:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topic not found in subject")

    all_subject_qs = get_questions_for_subject(subject_id)
    if not all_subject_qs:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No questions available for subject")

    now = datetime.now(timezone.utc).isoformat()

    def _create_assessment(assessments: list[dict]) -> list[dict]:
        seq = len(assessments) + 1
        assessment = {
            "id": f"ASM-{student_id}-{seq:04d}",
            "student_id": student_id,
            "subject_id": subject_id,
            "subject_name": subject["name"],
            "topic_id": topic_id,
            "status": "in_progress",
            "started_at": now,
            "completed_at": None,
            "questions_attempted": 0,
            "correct_answers": 0,
            "incorrect_answers": 0,
            "attempt_ids": [],
            "concepts_assessed": [],
        }
        assessments.append(assessment)
        return assessments

    assessments = store.update("assessments.json", _create_assessment, default=[])
    created = assessments[-1]

    # Ensure cycle exists
    def _ensure_cycle(cycles: list[dict]) -> list[dict]:
        _get_or_create_cycle(cycles, student_id, subject_id, len(all_subject_qs))
        return cycles

    store.update("cycles.json", _ensure_cycle, default=[])

    return {
        "assessment": created,
        "cycle_progress": get_cycle_progress(student_id, subject_id),
    }


def get_next_question_for_assessment(student_id: str, assessment_id: str) -> dict:
    assessments = store.read("assessments.json", default=[])
    assessment = next((a for a in assessments if a["id"] == assessment_id), None)
    if not assessment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found")
    if assessment["student_id"] != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized for this assessment")

    subject_id = assessment["subject_id"]
    topic_id = assessment.get("topic_id")

    all_subject_qs = get_questions_for_subject(subject_id)
    cycles = store.read("cycles.json", default=[])
    cycle = next(
        (c for c in cycles if c["student_id"] == student_id and c["subject_id"] == subject_id),
        None,
    )
    attempted_in_cycle = set(cycle["attempted_question_ids"]) if cycle else set()

    # Strict no-repetition: filter out questions already attempted in this cycle
    eligible_subject_qs = [q for q in all_subject_qs if q["id"] not in attempted_in_cycle]

    # If topic filter is set, prefer unattempted questions in that topic; if all topic questions
    # were already attempted in this cycle, fall back to remaining eligible questions in the subject
    # (or if entire subject cycle is done, cycle restarts automatically on submit).
    if topic_id:
        topic_eligible = [q for q in eligible_subject_qs if q["topic_id"] == topic_id]
        eligible_qs = topic_eligible if topic_eligible else eligible_subject_qs
    else:
        eligible_qs = eligible_subject_qs

    if not eligible_qs:
        # Cycle is full; restart cycle cleanly so student can continue
        def _restart(cycs: list[dict]) -> list[dict]:
            c = _get_or_create_cycle(cycs, student_id, subject_id, len(all_subject_qs))
            c["cycle_number"] += 1
            c["completed_cycles"] += 1
            c["attempted_question_ids"] = []
            c["updated_at"] = datetime.now(timezone.utc).isoformat()
            return cycs

        store.update("cycles.json", _restart, default=[])
        eligible_qs = get_questions_for_subject(subject_id, topic_id) or all_subject_qs

    mastery_map = _get_student_concept_mastery_map(student_id, subject_id)
    selected_q, diagnostics = select_next_adaptive_question(eligible_qs, mastery_map)
    if not selected_q:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No eligible questions available")

    concept_lookup = build_concept_lookup()
    c_meta = concept_lookup.get(selected_q["concept_id"], {})

    # Return sanitized question (never leak correct_answer or explanation before submission)
    return {
        "assessment_id": assessment_id,
        "question": {
            "id": selected_q["id"],
            "subject_id": selected_q["subject_id"],
            "subject_name": c_meta.get("subject_name", assessment["subject_name"]),
            "topic_id": selected_q["topic_id"],
            "topic_name": c_meta.get("topic_name", ""),
            "concept_id": selected_q["concept_id"],
            "concept_name": c_meta.get("concept_name", ""),
            "difficulty": selected_q["difficulty"],
            "grade_level": selected_q.get("grade_level", ""),
            "question_text": selected_q["question_text"],
            "options": selected_q["options"],
            "source_reference": selected_q.get("source_reference", ""),
        },
        "adaptive_diagnostics": diagnostics,
        "cycle_progress": get_cycle_progress(student_id, subject_id),
    }


def submit_answer(
    student_id: str,
    assessment_id: str,
    question_id: str,
    selected_option: str,
    response_time_ms: int | None = None,
) -> dict:
    assessments = store.read("assessments.json", default=[])
    assessment = next((a for a in assessments if a["id"] == assessment_id), None)
    if not assessment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found")
    if assessment["student_id"] != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized for this assessment")

    question = get_question_by_id(question_id)
    if not question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")

    subject_id = assessment["subject_id"]
    if question["subject_id"] != subject_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Question does not belong to assessment subject")

    # Prevent duplicate submission of the same question in the same assessment or current cycle
    existing_attempts = store.read("attempts.json", default=[])
    if any(
        a["assessment_id"] == assessment_id and a["question_id"] == question_id
        for a in existing_attempts
    ):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Question already submitted in this assessment")

    all_subject_qs = get_questions_for_subject(subject_id)
    total_subject_qs = len(all_subject_qs)
    now = datetime.now(timezone.utc).isoformat()
    is_correct = selected_option == question["correct_answer"]

    # 1. Update question cycle & determine cycle number for this attempt
    cycle_info: dict = {}

    def _update_cycle(cycles: list[dict]) -> list[dict]:
        c = _get_or_create_cycle(cycles, student_id, subject_id, total_subject_qs)
        if question_id in c["attempted_question_ids"]:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Question already attempted in current cycle",
            )
        cycle_info["attempt_cycle_number"] = c["cycle_number"]
        c["attempted_question_ids"].append(question_id)
        c["updated_at"] = now

        if len(c["attempted_question_ids"]) >= total_subject_qs:
            # Automatically start next cycle while preserving all historical attempts & BKT mastery
            c["completed_cycles"] += 1
            c["cycle_number"] += 1
            c["attempted_question_ids"] = []
            cycle_info["cycle_restarted"] = True
        else:
            cycle_info["cycle_restarted"] = False
        return cycles

    store.update("cycles.json", _update_cycle, default=[])

    # 2. Update BKT Mastery for (student_id, concept_id)
    concept_id = question["concept_id"]
    params = get_bkt_params(question.get("difficulty"))
    bkt_result: dict = {}

    def _update_mastery(mastery_list: list[dict]) -> list[dict]:
        rec = next(
            (m for m in mastery_list if m["student_id"] == student_id and m["concept_id"] == concept_id),
            None,
        )
        p_before = rec["mastery_probability"] if rec else params.p_l0
        res = update_mastery(p_before, is_correct, params)
        bkt_result.update(res)

        if rec:
            rec["mastery_probability"] = res["p_l_after"]
            rec["attempts_count"] += 1
            if is_correct:
                rec["correct_count"] += 1
            else:
                rec["incorrect_count"] += 1
            rec["updated_at"] = now
            rec["history"].append({
                "timestamp": now,
                "question_id": question_id,
                "is_correct": is_correct,
                "mastery_before": res["p_l_before"],
                "mastery_after": res["p_l_after"],
            })
        else:
            mastery_list.append({
                "id": f"MST-{student_id}-{concept_id}",
                "student_id": student_id,
                "subject_id": subject_id,
                "concept_id": concept_id,
                "mastery_probability": res["p_l_after"],
                "attempts_count": 1,
                "correct_count": 1 if is_correct else 0,
                "incorrect_count": 0 if is_correct else 1,
                "updated_at": now,
                "history": [{
                    "timestamp": now,
                    "question_id": question_id,
                    "is_correct": is_correct,
                    "mastery_before": res["p_l_before"],
                    "mastery_after": res["p_l_after"],
                }],
            })
        return mastery_list

    store.update("mastery.json", _update_mastery, default=[])

    # 3. Record Attempt
    concept_lookup = build_concept_lookup()
    c_meta = concept_lookup.get(concept_id, {})
    attempt_holder: dict = {}

    def _append_attempt(attempts: list[dict]) -> list[dict]:
        attempt_id = f"ATT-{student_id}-{len(attempts) + 1:05d}"
        attempt = {
            "id": attempt_id,
            "student_id": student_id,
            "assessment_id": assessment_id,
            "subject_id": subject_id,
            "subject_name": c_meta.get("subject_name", assessment["subject_name"]),
            "topic_id": question["topic_id"],
            "topic_name": c_meta.get("topic_name", ""),
            "concept_id": concept_id,
            "concept_name": c_meta.get("concept_name", ""),
            "question_id": question_id,
            "question_text": question["question_text"],
            "selected_option": selected_option,
            "correct_answer": question["correct_answer"],
            "is_correct": is_correct,
            "cycle_number": cycle_info["attempt_cycle_number"],
            "mastery_before": bkt_result["p_l_before"],
            "mastery_after": bkt_result["p_l_after"],
            "response_time_ms": response_time_ms,
            "timestamp": now,
        }
        attempts.append(attempt)
        attempt_holder["attempt"] = attempt
        return attempts

    store.update("attempts.json", _append_attempt, default=[])
    attempt = attempt_holder["attempt"]

    # 4. Misconception Detection (if incorrect & option has misconception tag)
    detected_misconception = None
    if not is_correct:
        m_tags = question.get("misconception_tags", {})
        tag_info = m_tags.get(selected_option)
        if tag_info:
            def _update_misconceptions(records: list[dict]) -> list[dict]:
                return record_misconception_event(
                    records=records,
                    student_id=student_id,
                    subject_id=subject_id,
                    concept_id=concept_id,
                    question_id=question_id,
                    selected_option=selected_option,
                    tag=tag_info["tag"],
                    description=tag_info["description"],
                    attempt_id=attempt["id"],
                )

            updated_misc = store.update("misconceptions.json", _update_misconceptions, default=[])
            detected_misconception = next(
                (
                    r for r in updated_misc
                    if r["student_id"] == student_id
                    and r["concept_id"] == concept_id
                    and r["tag"] == tag_info["tag"]
                ),
                None,
            )

    # 5. Update Assessment record
    def _update_assessment(assessments_list: list[dict]) -> list[dict]:
        a = next(x for x in assessments_list if x["id"] == assessment_id)
        a["questions_attempted"] += 1
        if is_correct:
            a["correct_answers"] += 1
        else:
            a["incorrect_answers"] += 1
        a["attempt_ids"].append(attempt["id"])
        if concept_id not in a["concepts_assessed"]:
            a["concepts_assessed"].append(concept_id)
        a["updated_at"] = now
        return assessments_list

    store.update("assessments.json", _update_assessment, default=[])

    return {
        "attempt_id": attempt["id"],
        "is_correct": is_correct,
        "selected_option": selected_option,
        "correct_answer": question["correct_answer"],
        "explanation": question["explanation"],
        "concept_id": concept_id,
        "concept_name": c_meta.get("concept_name", ""),
        "bkt_update": bkt_result,
        "misconception_signal": detected_misconception,
        "cycle_restarted": cycle_info["cycle_restarted"],
        "cycle_progress": get_cycle_progress(student_id, subject_id),
    }


def complete_assessment(student_id: str, assessment_id: str) -> dict:
    now = datetime.now(timezone.utc).isoformat()
    result_holder: dict = {}

    def _finish(assessments: list[dict]) -> list[dict]:
        a = next((x for x in assessments if x["id"] == assessment_id), None)
        if not a:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found")
        if a["student_id"] != student_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
        a["status"] = "completed"
        if not a.get("completed_at"):
            a["completed_at"] = now
        result_holder["assessment"] = a
        return assessments

    store.update("assessments.json", _finish, default=[])
    return get_assessment_result(student_id, assessment_id)


def get_assessment_result(student_id: str, assessment_id: str) -> dict:
    assessments = store.read("assessments.json", default=[])
    a = next((x for x in assessments if x["id"] == assessment_id), None)
    if not a:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found")
    if a["student_id"] != student_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    attempts = [
        att for att in store.read("attempts.json", default=[])
        if att["assessment_id"] == assessment_id
    ]
    total = a["questions_attempted"]
    accuracy = round((a["correct_answers"] / total) * 100, 1) if total > 0 else 0.0
    concept_lookup = build_concept_lookup()
    mastery_map = _get_student_concept_mastery_map(student_id, a["subject_id"])

    concept_breakdown = []
    for cid in a.get("concepts_assessed", []):
        c_attempts = [x for x in attempts if x["concept_id"] == cid]
        c_correct = sum(1 for x in c_attempts if x["is_correct"])
        c_meta = concept_lookup.get(cid, {})
        m_rec = mastery_map.get(cid)
        concept_breakdown.append({
            "concept_id": cid,
            "concept_name": c_meta.get("concept_name", cid),
            "attempted": len(c_attempts),
            "correct": c_correct,
            "mastery_probability": m_rec["mastery_probability"] if m_rec else 0.25,
        })

    return {
        "assessment": {**a, "accuracy": accuracy},
        "attempts": attempts,
        "concept_breakdown": concept_breakdown,
        "cycle_progress": get_cycle_progress(student_id, a["subject_id"]),
    }
