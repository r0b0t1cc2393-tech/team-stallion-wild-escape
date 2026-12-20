"""Configuration and secret handling for Wild Escape.

Secrets are read only from the process environment or the repo-root .env
file on the demo machine.  Nothing in this module returns a secret value
to an API caller; public helpers expose provider names/booleans only.
"""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BACKEND_DIR = os.path.join(ROOT, "backend")
FRONTEND_DIR = os.path.join(ROOT, "frontend")
DATA_DIR = os.path.join(ROOT, "data")
VERSION = "2.0.0"


def load_env(path=None):
    """Load KEY=VALUE lines from repo-root .env without overriding env."""
    path = path or os.path.join(ROOT, ".env")
    try:
        with open(path, encoding="utf-8") as handle:
            for raw in handle:
                line = raw.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, value = line.split("=", 1)
                key = key.strip()
                value = value.strip().strip('"').strip("'")
                # Placeholder values in .env.example must never count as keys.
                if value and not value.startswith(("your-", "paste-", "<")):
                    os.environ.setdefault(key, value)
    except FileNotFoundError:
        pass


load_env()


def env_int(name, default, minimum=1, maximum=100000):
    try:
        return max(minimum, min(maximum, int(os.environ.get(name, default))))
    except (TypeError, ValueError):
        return default


def env_float(name, default, minimum=0.1, maximum=120.0):
    try:
        return max(minimum, min(maximum, float(os.environ.get(name, default))))
    except (TypeError, ValueError):
        return default


# Provider order is binding (PRD): Groq -> Gemini -> NVIDIA NIM ->
# OpenRouter -> Offline grounded assistant.
PROVIDER_SPECS = [
    {
        "name": "Groq",
        "kind": "openai",
        "key_env": "GROQ_API_KEY",
        "model_env": "GROQ_MODEL",
        "default_model": "llama-3.3-70b-versatile",
        "url": "https://api.groq.com/openai/v1/chat/completions",
    },
    {
        "name": "Gemini",
        "kind": "gemini",
        "key_env": "GEMINI_API_KEY",
        "model_env": "GEMINI_MODEL",
        "default_model": "gemini-2.0-flash",
        "url": "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
    },
    {
        "name": "NVIDIA NIM",
        "kind": "openai",
        "key_env": "NVIDIA_API_KEY",
        "model_env": "NVIDIA_MODEL",
        "default_model": "meta/llama-3.1-70b-instruct",
        "url": "https://integrate.api.nvidia.com/v1/chat/completions",
    },
    {
        "name": "OpenRouter",
        "kind": "openai",
        "key_env": "OPENROUTER_API_KEY",
        "model_env": "OPENROUTER_MODEL",
        "default_model": "meta-llama/llama-3.3-70b-instruct:free",
        "url": "https://openrouter.ai/api/v1/chat/completions",
    },
]


def provider_configured():
    """Return {provider_name: bool}; never returns key values."""
    return {spec["name"]: bool(os.environ.get(spec["key_env"])) for spec in PROVIDER_SPECS}


def configured_provider_names():
    return [name for name, present in provider_configured().items() if present]
