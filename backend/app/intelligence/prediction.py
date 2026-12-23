"""Response prediction model using BKT parameters."""
from app.intelligence.bkt import BKTParams, DEFAULT_BKT_PARAMS, clamp_prob


def predict_correct_probability(p_l: float, params: BKTParams = DEFAULT_BKT_PARAMS) -> float:
    """
    Predict probability of a correct response:
    P(correct) = P(L)(1 - P(S)) + (1 - P(L))P(G)
    """
    p_l = clamp_prob(p_l)
    p_corr = p_l * (1.0 - params.p_s) + (1.0 - p_l) * params.p_g
    return clamp_prob(p_corr)
