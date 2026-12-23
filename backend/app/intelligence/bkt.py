"""Bayesian Knowledge Tracing (BKT) mastery estimation."""
from dataclasses import dataclass


@dataclass(frozen=True)
class BKTParams:
    p_l0: float = 0.25  # Initial mastery probability
    p_t: float = 0.18   # Learning transition probability
    p_g: float = 0.20   # Guess probability
    p_s: float = 0.10   # Slip probability


DIFFICULTY_BKT_PARAMS: dict[str, BKTParams] = {
    "easy": BKTParams(p_l0=0.30, p_t=0.20, p_g=0.25, p_s=0.08),
    "medium": BKTParams(p_l0=0.25, p_t=0.18, p_g=0.20, p_s=0.10),
    "hard": BKTParams(p_l0=0.20, p_t=0.15, p_g=0.15, p_s=0.12),
}

DEFAULT_BKT_PARAMS = BKTParams()


def get_bkt_params(difficulty: str | None = None) -> BKTParams:
    if difficulty and difficulty.lower() in DIFFICULTY_BKT_PARAMS:
        return DIFFICULTY_BKT_PARAMS[difficulty.lower()]
    return DEFAULT_BKT_PARAMS


def clamp_prob(p: float, eps: float = 1e-4) -> float:
    return max(eps, min(1.0 - eps, p))


def posterior_mastery(p_l: float, is_correct: bool, params: BKTParams = DEFAULT_BKT_PARAMS) -> float:
    """Compute Bayesian posterior P(L | response) before learning transition."""
    p_l = clamp_prob(p_l)
    if is_correct:
        num = p_l * (1.0 - params.p_s)
        den = num + (1.0 - p_l) * params.p_g
    else:
        num = p_l * params.p_s
        den = num + (1.0 - p_l) * (1.0 - params.p_g)

    if den <= 0.0:
        return p_l
    return clamp_prob(num / den)


def update_mastery(p_l: float, is_correct: bool, params: BKTParams = DEFAULT_BKT_PARAMS) -> dict[str, float]:
    """Full BKT update returning posterior and transitioned P(L_next)."""
    p_given_resp = posterior_mastery(p_l, is_correct, params)
    p_next = p_given_resp + (1.0 - p_given_resp) * params.p_t
    return {
        "p_l_before": round(p_l, 6),
        "p_l_posterior": round(p_given_resp, 6),
        "p_l_after": round(clamp_prob(p_next), 6),
    }
