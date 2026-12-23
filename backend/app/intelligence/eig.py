"""Expected Information Gain (EIG) calculation for adaptive question selection."""
import math
from app.intelligence.bkt import BKTParams, DEFAULT_BKT_PARAMS, clamp_prob, posterior_mastery
from app.intelligence.prediction import predict_correct_probability


def binary_entropy(p: float) -> float:
    """Compute Shannon binary entropy H(p) in bits."""
    p = clamp_prob(p, eps=1e-9)
    return -(p * math.log2(p) + (1.0 - p) * math.log2(1.0 - p))


def expected_information_gain(p_l: float, params: BKTParams = DEFAULT_BKT_PARAMS) -> dict[str, float]:
    """
    Calculate Expected Information Gain:
    EIG = H(P(L)) - [P(correct)*H(P(L|correct)) + P(incorrect)*H(P(L|incorrect))]
    Uses consistent Bayesian posteriors so EIG >= 0 by concavity of entropy.
    """
    p_l = clamp_prob(p_l)
    current_entropy = binary_entropy(p_l)

    p_correct = predict_correct_probability(p_l, params)
    p_incorrect = 1.0 - p_correct

    p_l_correct = posterior_mastery(p_l, True, params)
    p_l_incorrect = posterior_mastery(p_l, False, params)

    expected_post_entropy = (
        p_correct * binary_entropy(p_l_correct)
        + p_incorrect * binary_entropy(p_l_incorrect)
    )
    eig = max(0.0, current_entropy - expected_post_entropy)

    return {
        "current_entropy": round(current_entropy, 6),
        "expected_posterior_entropy": round(expected_post_entropy, 6),
        "eig": round(eig, 6),
        "predicted_p_correct": round(p_correct, 6),
    }
