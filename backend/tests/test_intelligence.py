"""Unit tests for BKT, Response Prediction, Entropy/EIG, Adaptive Selection, and Misconception Detection."""
from app.intelligence.adaptive_engine import select_next_adaptive_question
from app.intelligence.bkt import BKTParams, posterior_mastery, update_mastery
from app.intelligence.eig import binary_entropy, expected_information_gain
from app.intelligence.misconception import classify_misconception_confidence, record_misconception_event
from app.intelligence.prediction import predict_correct_probability


def test_bkt_correct_and_incorrect_updates():
    params = BKTParams(p_l0=0.25, p_t=0.18, p_g=0.20, p_s=0.10)
    res_correct = update_mastery(0.25, True, params)
    assert res_correct["p_l_posterior"] > 0.25
    assert res_correct["p_l_after"] > res_correct["p_l_posterior"]

    res_incorrect = update_mastery(0.60, False, params)
    assert res_incorrect["p_l_posterior"] < 0.60
    assert res_incorrect["p_l_after"] < 0.60


def test_response_prediction_formula():
    params = BKTParams(p_l0=0.25, p_t=0.18, p_g=0.20, p_s=0.10)
    # P(correct) = 0.5*(0.9) + 0.5*(0.2) = 0.45 + 0.10 = 0.55
    p_corr = predict_correct_probability(0.50, params)
    assert abs(p_corr - 0.55) < 1e-6


def test_entropy_and_eig_non_negative():
    assert abs(binary_entropy(0.5) - 1.0) < 1e-6
    assert binary_entropy(0.99) < binary_entropy(0.5)

    params = BKTParams(p_l0=0.25, p_t=0.18, p_g=0.20, p_s=0.10)
    eig_mid = expected_information_gain(0.50, params)
    eig_high = expected_information_gain(0.95, params)
    assert eig_mid["eig"] > 0.0
    assert eig_mid["eig"] > eig_high["eig"]


def test_adaptive_selection_picks_highest_eig():
    eligible = [
        {"id": "Q1", "concept_id": "C_HIGH", "difficulty": "medium"},
        {"id": "Q2", "concept_id": "C_UNCERTAIN", "difficulty": "medium"},
    ]
    mastery_map = {
        "C_HIGH": {"mastery_probability": 0.96, "attempts_count": 5},
        "C_UNCERTAIN": {"mastery_probability": 0.50, "attempts_count": 1},
    }
    selected, diag = select_next_adaptive_question(eligible, mastery_map)
    assert selected["id"] == "Q2"
    assert diag["selection_reason"] == "highest_expected_information_gain"
    assert diag["eig"] > 0.0


def test_misconception_detection_requires_repetition_for_confirmation():
    assert classify_misconception_confidence(1)[0] == "emerging_signal"
    assert classify_misconception_confidence(2)[0] == "possible_pattern"
    assert classify_misconception_confidence(3)[0] == "confirmed_pattern"

    records = []
    for i in range(1, 4):
        records = record_misconception_event(
            records=records,
            student_id="STU-1",
            subject_id="math",
            concept_id="math_c2_fractions_decimals",
            question_id=f"MATH-{i:03d}",
            selected_option="A",
            tag="add_numerators_denominators",
            description="Adds numerators and denominators directly",
            attempt_id=f"ATT-{i}",
        )
    assert len(records) == 1
    assert records[0]["occurrence_count"] == 3
    assert records[0]["status"] == "confirmed_pattern"
