"""Assessment and adaptive engine schemas."""
from pydantic import BaseModel, Field


class StartAssessmentRequest(BaseModel):
    subject_id: str
    topic_id: str | None = None


class SubmitAnswerRequest(BaseModel):
    assessment_id: str
    question_id: str
    selected_option: str = Field(..., pattern="^[ABCD]$")
    response_time_ms: int | None = Field(default=None, ge=0)
