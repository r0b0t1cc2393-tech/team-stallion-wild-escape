"""LLM provider router: Groq -> Gemini -> NVIDIA NIM -> OpenRouter.

Keys come only from environment / repo-root .env (see config.py).  Error
handling never includes a key, request header or provider response body in
anything returned to the browser.  On 429 / 5xx / timeout / network error a
provider is cooled down and the next provider is tried; the caller then
falls back to the offline grounded assistant.
"""
import json
import os
import threading
import time
import urllib.error
import urllib.request

from config import PROVIDER_SPECS, env_float, env_int, provider_configured

_lock = threading.Lock()
_cooldown_until = {}


def _timeout():
    return env_float("LLM_TIMEOUT_SECONDS", 20, minimum=2, maximum=60)


def _cooldown_seconds():
    return env_int("LLM_COOLDOWN_SECONDS", 120, minimum=5, maximum=3600)


def provider_status():
    """Names/booleans/cooldown only — never key values."""
    now = time.time()
    configured = provider_configured()
    return [
        {
            "name": spec["name"],
            "configured": configured[spec["name"]],
            "cooling_down": _cooldown_until.get(spec["name"], 0) > now,
        }
        for spec in PROVIDER_SPECS
    ]


def _mark_cooldown(name):
    with _lock:
        _cooldown_until[name] = time.time() + _cooldown_seconds()


def _post_json(url, payload, headers):
    body = json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(url, data=body, headers=headers, method="POST")
    with urllib.request.urlopen(request, timeout=_timeout()) as response:
        return json.loads(response.read().decode("utf-8"))


def _call_openai_compatible(spec, key, system, question, history):
    model = os.environ.get(spec["model_env"]) or spec["default_model"]
    messages = [{"role": "system", "content": system}]
    for turn in history[-6:]:
        role = turn.get("role")
        content = str(turn.get("content", ""))[:2000]
        if role in ("user", "assistant") and content:
            messages.append({"role": role, "content": content})
    messages.append({"role": "user", "content": question})
    data = _post_json(
        spec["url"],
        {"model": model, "messages": messages, "max_tokens": 500, "temperature": 0.3},
        {"Authorization": "Bearer " + key, "Content-Type": "application/json"},
    )
    return data["choices"][0]["message"]["content"].strip()


def _call_gemini(spec, key, system, question, history):
    model = os.environ.get(spec["model_env"]) or spec["default_model"]
    transcript = ""
    for turn in history[-6:]:
        content = str(turn.get("content", ""))[:2000]
        if content:
            transcript += f"{turn.get('role', 'user')}: {content}\n"
    prompt = system + "\n\n" + transcript + "\nQuestion: " + question
    data = _post_json(
        spec["url"].format(model=model),
        {"contents": [{"parts": [{"text": prompt}]}],
         "generationConfig": {"maxOutputTokens": 500, "temperature": 0.3}},
        {"x-goog-api-key": key, "Content-Type": "application/json"},
    )
    return data["candidates"][0]["content"]["parts"][0]["text"].strip()


def llm_chat(system, question, history=None):
    """Try providers in PRD order. Returns {answer, provider} or None.

    None means: no key configured, all cooling down, or every configured
    provider failed — the caller must use the offline assistant and label
    it honestly.  Failure reasons are deliberately not exposed.
    """
    history = history or []
    now = time.time()
    for spec in PROVIDER_SPECS:
        key = os.environ.get(spec["key_env"])
        if not key or _cooldown_until.get(spec["name"], 0) > now:
            continue
        try:
            if spec["kind"] == "gemini":
                answer = _call_gemini(spec, key, system, question, history)
            else:
                answer = _call_openai_compatible(spec, key, system, question, history)
            if answer:
                return {"answer": answer, "provider": spec["name"], "offline": False}
            _mark_cooldown(spec["name"])
        except Exception:
            # 429/5xx/timeout/network/parse errors all behave the same:
            # cool this provider down and try the next one.  The exception
            # text is never returned or logged with request details.
            _mark_cooldown(spec["name"])
            continue
    return None
