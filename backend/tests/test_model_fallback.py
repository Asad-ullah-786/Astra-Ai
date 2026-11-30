import asyncio

from types import SimpleNamespace

from app.ai.provider import AIProviderError, GeminiProvider, InstalledModel, OllamaProvider
from app.services.chat import get_model_fallback_candidates, is_retryable_model_error


def test_high_demand_errors_are_transient_but_auth_errors_are_not():
    assert is_retryable_model_error(
        AIProviderError(
            "This model is currently experiencing high demand. Spikes in demand are usually temporary."
        )
    )
    assert is_retryable_model_error(AIProviderError("Gemini rate limit reached."))
    assert is_retryable_model_error(
        AIProviderError("Gemini model 'gemini-old' is unavailable for generation.")
    )
    assert not is_retryable_model_error(AIProviderError("Gemini rejected the request. Check the API key."))


def test_fallback_candidates_include_only_other_free_gemini_models(monkeypatch):
    async def list_models(_provider):
        return [
            InstalledModel("gemini-2.5-flash", 0, None, None),
            InstalledModel("gemini-2.5-flash-lite", 0, None, None),
            InstalledModel("gemini-2.0-flash", 0, None, None),
            InstalledModel("gemini-4-carbon", 0, None, None),
        ]

    monkeypatch.setattr(GeminiProvider, "list_models", list_models)
    current_model = GeminiProvider("gemini-2.5-flash", api_key="personal-test-key")
    candidates, errors = asyncio.run(
        get_model_fallback_candidates(
            current_model,
            provider_key="personal-test-key",
            provider_name="gemini",
        )
    )

    assert [candidate.name for candidate in candidates] == [
        "gemini:gemini-2.5-flash-lite",
        "gemini:gemini-2.0-flash",
    ]
    assert errors == []


def test_fallback_candidates_use_installed_ollama_when_no_free_gemini_alternative(monkeypatch):
    async def gemini_models(_provider):
        return [
            InstalledModel("gemini-2.5-flash", 0, None, None),
            InstalledModel("gemini-4-carbon", 0, None, None),
        ]

    async def ollama_models(_provider):
        return [
            InstalledModel("qwen2.5:1.5b", 1_000_000_000, "1.5B", None),
            InstalledModel("qwen2.5:3b", 2_000_000_000, "3B", None),
        ]

    monkeypatch.setattr(GeminiProvider, "list_models", gemini_models)
    monkeypatch.setattr(OllamaProvider, "list_models", ollama_models)
    monkeypatch.setattr(
        "app.ai.provider.get_settings",
        lambda: SimpleNamespace(
            gemini_api_key="test-key",
            ollama_url="http://127.0.0.1:11434",
            ollama_api_key="",
            is_vercel_deployment=False,
        ),
    )
    current_model = GeminiProvider("gemini-2.5-flash", api_key="test-key")
    candidates, errors = asyncio.run(get_model_fallback_candidates(current_model))

    assert [candidate.name for candidate in candidates] == [
        "ollama:qwen2.5:3b",
        "ollama:qwen2.5:1.5b",
    ]
    assert errors == []
