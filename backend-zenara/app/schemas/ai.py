from pydantic import BaseModel


class AIRecommendation(BaseModel):
    title: str
    insight: str
    action: str
    impact: str


class AIHealthCheckResponse(BaseModel):
    month: str
    provider_used: str
    model_used: str
    summary: str
    recommendations: list[AIRecommendation]
    fallback_notice: str | None = None
