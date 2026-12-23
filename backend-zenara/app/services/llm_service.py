import json
import logging
import re
from typing import Any

import httpx

from app.core.config import get_settings
from app.schemas.ai import AIHealthCheckResponse, AIRecommendation
from app.schemas.dashboard import DashboardSummary

logger = logging.getLogger(__name__)


def build_financial_prompt(summary: DashboardSummary) -> str:
    category_lines = []
    for c in summary.categories:
        if c.amount > 0 or c.budget_limit is not None:
            limit_text = f" | Budget Limit: {c.budget_limit:,.2f}" if c.budget_limit is not None else ""
            over_text = " [OVER BUDGET]" if c.is_over_budget else ""
            category_lines.append(
                f"- {c.category}: {c.amount:,.2f} "
                f"({c.share_of_expenses_pct}% of expenses, {c.share_of_income_pct}% of income)"
                f"{limit_text}{over_text}"
            )
    categories_block = "\n".join(category_lines) if category_lines else "- No expenses recorded yet."

    r = summary.rule_50_30_20
    return f"""You are a sharp, empathetic personal financial advisor reviewing a user's real monthly budget for {summary.month}.

USER'S ACTUAL NUMBERS:
- Total Monthly Income: {summary.total_income:,.2f} ({summary.income_count} entries)
- Total Monthly Expenses: {summary.total_expenses:,.2f} ({summary.expense_count} entries)
- Net Savings: {summary.savings_amount:,.2f}
- Savings Rate: {summary.savings_rate_pct}%

50/30/20 RULE BREAKDOWN:
- Needs (Housing, Food, Transport, Health): {r.needs_amount:,.2f} ({r.needs_pct}% of income, target <= 50%)
- Wants (Entertainment, Subscriptions, Other): {r.wants_amount:,.2f} ({r.wants_pct}% of income, target <= 30%)
- Savings: {r.savings_amount:,.2f} ({r.savings_pct}% of income, target >= 20%)

CATEGORY BREAKDOWN:
{categories_block}

STRICT INSTRUCTIONS:
1. Return ONLY valid JSON (no markdown fences, no extra prose) matching this exact schema:
{{
  "summary": "2-sentence assessment referencing their exact income, expenses, and savings rate.",
  "recommendations": [
    {{
      "title": "Short punchy title",
      "insight": "Specific observation citing their ACTUAL numbers and percentages.",
      "action": "Concrete step they can take next month.",
      "impact": "Estimated monthly savings or improvement in numbers."
    }}
  ]
}}
2. Provide EXACTLY 3 personalised recommendations.
3. NEVER give generic advice like "spend less on food". Every insight and impact MUST cite the user's real numbers/percentages above.
4. Do not invent categories that are not listed.
"""


def _extract_json(text: str) -> dict[str, Any]:
    cleaned = text.strip()
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned)
    if fence_match:
        cleaned = fence_match.group(1).strip()
    return json.loads(cleaned)


def _call_openrouter(prompt: str, api_key: str, model: str) -> dict[str, Any]:
    url = "https://openrouter.ai/api/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:5173",
        "X-Title": "BudgetWise",
    }
    payload = {
        "model": model,
        "temperature": 0.4,
        "messages": [
            {"role": "system", "content": "You return only valid JSON with no markdown fences."},
            {"role": "user", "content": prompt},
        ],
    }
    with httpx.Client(timeout=30.0) as client:
        resp = client.post(url, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
    text = data["choices"][0]["message"]["content"]
    return _extract_json(text)


def _call_gemini(prompt: str, api_key: str, model: str) -> dict[str, Any]:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.4,
            "responseMimeType": "application/json",
        },
    }
    with httpx.Client(timeout=25.0) as client:
        resp = client.post(url, params={"key": api_key}, json=payload)
        resp.raise_for_status()
        data = resp.json()
    text = data["candidates"][0]["content"]["parts"][0]["text"]
    return _extract_json(text)


def _call_openai(prompt: str, api_key: str, model: str) -> dict[str, Any]:
    url = "https://api.openai.com/v1/chat/completions"
    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    payload = {
        "model": model,
        "temperature": 0.4,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": "You return only valid JSON."},
            {"role": "user", "content": prompt},
        ],
    }
    with httpx.Client(timeout=25.0) as client:
        resp = client.post(url, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
    text = data["choices"][0]["message"]["content"]
    return _extract_json(text)


def _call_anthropic(prompt: str, api_key: str, model: str) -> dict[str, Any]:
    url = "https://api.anthropic.com/v1/messages"
    headers = {
        "x-api-key": api_key,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
    }
    payload = {
        "model": model,
        "max_tokens": 900,
        "temperature": 0.4,
        "messages": [{"role": "user", "content": prompt}],
    }
    with httpx.Client(timeout=25.0) as client:
        resp = client.post(url, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
    text = data["content"][0]["text"]
    return _extract_json(text)


def _call_mistral(prompt: str, api_key: str, model: str) -> dict[str, Any]:
    url = "https://api.mistral.ai/v1/chat/completions"
    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    payload = {
        "model": model,
        "temperature": 0.4,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": "You return only valid JSON."},
            {"role": "user", "content": prompt},
        ],
    }
    with httpx.Client(timeout=25.0) as client:
        resp = client.post(url, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
    text = data["choices"][0]["message"]["content"]
    return _extract_json(text)


def _build_local_fallback(summary: DashboardSummary) -> tuple[str, list[AIRecommendation]]:
    """Data-driven local fallback if no LLM API keys are configured or all providers fail."""
    r = summary.rule_50_30_20
    top_categories = [c for c in summary.categories if c.amount > 0]
    top_cat = top_categories[0] if top_categories else None

    if summary.total_income <= 0:
        return (
            f"No income entries are recorded for {summary.month} yet, with {summary.total_expenses:,.2f} in expenses.",
            [
                AIRecommendation(
                    title="Record your monthly income first",
                    insight=f"Your dashboard shows 0.00 income against {summary.total_expenses:,.2f} in expenses for {summary.month}.",
                    action="Add your salary or primary income sources in the Income tab.",
                    impact="Unlocks accurate savings rate and 50/30/20 rule tracking.",
                ),
                AIRecommendation(
                    title="Set category budget limits",
                    insight="Proactive caps prevent overspending before the end of the month.",
                    action="Configure monthly limits for your top categories like Housing and Food.",
                    impact="Gives instant visual alerts whenever spending exceeds your plan.",
                ),
                AIRecommendation(
                    title="Track fixed vs. variable costs",
                    insight=f"You currently have {summary.expense_count} expense entries logged for {summary.month}.",
                    action="Log recurring bills (Housing, Subscriptions) early in the month.",
                    impact="Makes cash flow forecasting clearer for the rest of the month.",
                ),
            ],
        )

    recs: list[AIRecommendation] = []
    if top_cat:
        trim = round(top_cat.amount * 0.12, 2)
        recs.append(
            AIRecommendation(
                title=f"Review {top_cat.category} spend",
                insight=f"{top_cat.category} is your largest expense at {top_cat.amount:,.2f} ({top_cat.share_of_income_pct}% of income, {top_cat.share_of_expenses_pct}% of total spending).",
                action=f"Audit {top_cat.category} line items and look for a 10-15% reduction next month.",
                impact=f"A 12% reduction frees up about {trim:,.2f} per month.",
            )
        )

    if r.wants_pct > 30:
        excess = round(r.wants_amount - (summary.total_income * 0.30), 2)
        recs.append(
            AIRecommendation(
                title="Bring Wants closer to 30%",
                insight=f"Your Wants (Entertainment, Subscriptions, Other) total {r.wants_amount:,.2f}, which is {r.wants_pct}% of income vs. the 30% target.",
                action="Pause unused subscriptions or cap discretionary spending for the rest of the month.",
                impact=f"Cutting {excess:,.2f} brings Wants right back to the 30% benchmark.",
            )
        )
    else:
        recs.append(
            AIRecommendation(
                title="Keep Wants under control",
                insight=f"Your Wants total {r.wants_amount:,.2f} ({r.wants_pct}% of income), which is within the 30% benchmark.",
                action="Keep discretionary spending capped while automating your surplus into savings.",
                impact=f"Protects your current {summary.savings_rate_pct}% savings rate.",
            )
        )

    target_savings = round(summary.total_income * 0.20, 2)
    gap = round(target_savings - summary.savings_amount, 2)
    if gap > 0:
        recs.append(
            AIRecommendation(
                title="Close the 20% savings gap",
                insight=f"Your current savings are {summary.savings_amount:,.2f} ({summary.savings_rate_pct}%), which is {gap:,.2f} short of the 20% target ({target_savings:,.2f}).",
                action="Automate a transfer on payday so savings happen before discretionary spend.",
                impact=f"Saving an extra {gap:,.2f}/month reaches the 20% benchmark.",
            )
        )
    else:
        recs.append(
            AIRecommendation(
                title="Put your surplus to work",
                insight=f"Great job — you saved {summary.savings_amount:,.2f} ({summary.savings_rate_pct}% of income), beating the 20% target of {target_savings:,.2f}.",
                action="Move your surplus above 20% into an emergency fund or index investments.",
                impact=f"Preserves {summary.savings_amount:,.2f}/month in long-term wealth building.",
            )
        )

    summary_text = (
        f"In {summary.month}, you earned {summary.total_income:,.2f} and spent {summary.total_expenses:,.2f}, "
        f"saving {summary.savings_amount:,.2f} ({summary.savings_rate_pct}% savings rate)."
    )
    return summary_text, recs[:3]


def generate_health_check(summary: DashboardSummary) -> AIHealthCheckResponse:
    settings = get_settings()
    prompt = build_financial_prompt(summary)

    providers = [
        ("OpenRouter", settings.OPENROUTER_API_KEY, settings.OPENROUTER_MODEL, _call_openrouter),
        ("Mistral", settings.MISTRAL_API_KEY, settings.MISTRAL_MODEL, _call_mistral),
        ("Gemini", settings.GEMINI_API_KEY, settings.GEMINI_MODEL, _call_gemini),
        ("OpenAI", settings.OPENAI_API_KEY, settings.OPENAI_MODEL, _call_openai),
        ("Anthropic", settings.ANTHROPIC_API_KEY, settings.ANTHROPIC_MODEL, _call_anthropic),
    ]

    errors: list[str] = []
    for name, api_key, model, caller in providers:
        if not api_key or not api_key.strip():
            continue
        try:
            parsed = caller(prompt, api_key.strip(), model)
            recs = [AIRecommendation(**rec) for rec in parsed.get("recommendations", [])[:3]]
            if len(recs) == 3 and parsed.get("summary"):
                return AIHealthCheckResponse(
                    month=summary.month,
                    provider_used=name,
                    model_used=model,
                    summary=str(parsed["summary"]),
                    recommendations=recs,
                    fallback_notice=(
                        f"Earlier provider(s) failed ({'; '.join(errors)}); succeeded with {name}."
                        if errors
                        else None
                    ),
                )
            errors.append(f"{name}: incomplete JSON response")
        except Exception as exc:
            logger.warning("LLM provider %s failed: %s", name, exc)
            errors.append(f"{name}: {exc.__class__.__name__}")

    summary_text, local_recs = _build_local_fallback(summary)
    notice = (
        f"All configured LLM providers failed ({'; '.join(errors)}). Showing data-driven local analysis."
        if errors
        else "No LLM API key is configured in backend .env (Gemini, OpenAI, Anthropic, or Mistral). Showing data-driven local analysis."
    )
    return AIHealthCheckResponse(
        month=summary.month,
        provider_used="Local Rules Engine (Fallback)",
        model_used="budgetwise-50-30-20",
        summary=summary_text,
        recommendations=local_recs,
        fallback_notice=notice,
    )
