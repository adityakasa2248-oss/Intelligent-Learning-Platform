"""Misconception detection and pattern aggregation."""
from datetime import datetime, timezone


def classify_misconception_confidence(occurrence_count: int) -> tuple[str, str]:
    """
    Never present a single incorrect answer as confirmed evidence of a misconception.
    """
    if occurrence_count <= 1:
        return ("emerging_signal", "Single occurrence — insufficient evidence")
    if occurrence_count == 2:
        return ("possible_pattern", "2 occurrences — emerging pattern")
    return ("confirmed_pattern", f"{occurrence_count} occurrences — repeated misconception")


def record_misconception_event(
    records: list[dict],
    student_id: str,
    subject_id: str,
    concept_id: str,
    question_id: str,
    selected_option: str,
    tag: str,
    description: str,
    attempt_id: str,
) -> list[dict]:
    """Update or insert a misconception record for a student/concept/tag."""
    now = datetime.now(timezone.utc).isoformat()
    existing = next(
        (
            r for r in records
            if r["student_id"] == student_id
            and r["subject_id"] == subject_id
            and r["concept_id"] == concept_id
            and r["tag"] == tag
        ),
        None,
    )

    if existing:
        existing["occurrence_count"] += 1
        existing["last_seen_at"] = now
        existing["evidence"].append({
            "attempt_id": attempt_id,
            "question_id": question_id,
            "selected_option": selected_option,
            "timestamp": now,
        })
        status, label = classify_misconception_confidence(existing["occurrence_count"])
        existing["status"] = status
        existing["confidence_label"] = label
    else:
        status, label = classify_misconception_confidence(1)
        records.append({
            "id": f"MISC-{student_id}-{len(records) + 1:04d}",
            "student_id": student_id,
            "subject_id": subject_id,
            "concept_id": concept_id,
            "tag": tag,
            "description": description,
            "occurrence_count": 1,
            "status": status,
            "confidence_label": label,
            "first_seen_at": now,
            "last_seen_at": now,
            "evidence": [{
                "attempt_id": attempt_id,
                "question_id": question_id,
                "selected_option": selected_option,
                "timestamp": now,
            }],
        })
    return records
