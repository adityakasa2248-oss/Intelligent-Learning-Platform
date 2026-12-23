"""Class-wide analytics routes for teachers."""
from fastapi import APIRouter, Depends
from app.services.auth_service import require_teacher
from app.services.question_service import build_concept_lookup
from app.services.teacher_service import _get_assigned_students
from app.utils.json_store import store

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/overview")
def class_analytics_overview(teacher: dict = Depends(require_teacher)):
    assigned = _get_assigned_students(teacher["id"])
    assigned_ids = {s["id"] for s in assigned}
    mastery = [m for m in store.read("mastery.json", default=[]) if m["student_id"] in assigned_ids]
    misc = [m for m in store.read("misconceptions.json", default=[]) if m["student_id"] in assigned_ids]
    concept_lookup = build_concept_lookup()

    # Aggregate concept mastery across class
    concept_agg: dict[str, dict] = {}
    for m in mastery:
        cid = m["concept_id"]
        if cid not in concept_agg:
            meta = concept_lookup.get(cid, {})
            concept_agg[cid] = {
                "concept_id": cid,
                "concept_name": meta.get("concept_name", cid),
                "subject_name": meta.get("subject_name", m["subject_id"]),
                "mastery_sum": 0.0,
                "student_count": 0,
            }
        concept_agg[cid]["mastery_sum"] += m["mastery_probability"]
        concept_agg[cid]["student_count"] += 1

    concept_averages = [
        {
            "concept_id": v["concept_id"],
            "concept_name": v["concept_name"],
            "subject_name": v["subject_name"],
            "average_mastery": round((v["mastery_sum"] / v["student_count"]) * 100, 1),
            "student_count": v["student_count"],
        }
        for v in concept_agg.values()
    ]
    concept_averages.sort(key=lambda x: x["average_mastery"])

    return {
        "weakest_concepts": concept_averages[:12],
        "top_misconceptions": sorted(misc, key=lambda x: x["occurrence_count"], reverse=True)[:12],
    }
