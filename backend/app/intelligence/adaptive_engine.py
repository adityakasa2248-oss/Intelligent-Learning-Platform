"""Adaptive question selection engine combining BKT, Response Prediction, and EIG."""
from app.intelligence.bkt import DEFAULT_BKT_PARAMS, get_bkt_params
from app.intelligence.eig import expected_information_gain


def select_next_adaptive_question(
    eligible_questions: list[dict],
    concept_mastery_map: dict[str, dict],
) -> tuple[dict | None, dict]:
    """
    Select the most informative eligible question using Expected Information Gain (EIG).
    Operates strictly on already-filtered eligible questions (no-repetition cycle enforced upstream).
    Falls back to lowest-mastery / least-practiced concept if no positive EIG exists.
    """
    if not eligible_questions:
        return None, {"reason": "no_eligible_questions"}

    scored_candidates = []
    for q in eligible_questions:
        concept_id = q["concept_id"]
        c_state = concept_mastery_map.get(concept_id)
        params = get_bkt_params(q.get("difficulty"))
        p_l = c_state["mastery_probability"] if c_state else params.p_l0
        attempts_count = c_state["attempts_count"] if c_state else 0

        eig_info = expected_information_gain(p_l, params)
        scored_candidates.append({
            "question": q,
            "eig": eig_info["eig"],
            "predicted_p_correct": eig_info["predicted_p_correct"],
            "current_entropy": eig_info["current_entropy"],
            "expected_posterior_entropy": eig_info["expected_posterior_entropy"],
            "concept_mastery": p_l,
            "concept_attempts": attempts_count,
        })

    positive_eig = [c for c in scored_candidates if c["eig"] > 0.0]
    if positive_eig:
        # Highest EIG; tie-break by fewer concept attempts, then lower mastery
        best = max(
            positive_eig,
            key=lambda c: (c["eig"], -c["concept_attempts"], -c["concept_mastery"]),
        )
        reason = "highest_expected_information_gain"
    else:
        # Fallback when EIG cannot differentiate (e.g. all at boundary)
        best = min(
            scored_candidates,
            key=lambda c: (c["concept_mastery"], c["concept_attempts"]),
        )
        reason = "fallback_lowest_mastery"

    diagnostics = {
        "selection_reason": reason,
        "eig": best["eig"],
        "predicted_p_correct": best["predicted_p_correct"],
        "current_entropy": best["current_entropy"],
        "expected_posterior_entropy": best["expected_posterior_entropy"],
        "concept_mastery_before": round(best["concept_mastery"], 4),
        "candidates_evaluated": len(scored_candidates),
    }
    return best["question"], diagnostics
