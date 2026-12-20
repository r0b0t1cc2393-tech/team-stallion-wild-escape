"""One-step, safe API-key setup for the demo laptop.

Run:  python3 backend/setup_keys.py

Prompts with masked input (getpass, no echo) for each provider key and
writes the repo-root .env with restricted permissions where supported.
Key values are never printed, logged or returned — only provider names
configured are confirmed.  Press Enter to skip a provider or keep an
existing value.  Safe to re-run.  .env is gitignored; never commit it,
never paste keys into chat, frontend code or GitHub.

Check only:  python3 backend/setup_keys.py --check
"""
import getpass
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV_PATH = os.path.join(ROOT, ".env")
PROVIDERS = [
    ("Groq", "GROQ_API_KEY"),
    ("Gemini", "GEMINI_API_KEY"),
    ("NVIDIA NIM", "NVIDIA_API_KEY"),
    ("OpenRouter", "OPENROUTER_API_KEY"),
]


def read_existing(path=ENV_PATH):
    """Return {key_name: value} for existing .env entries (internal only)."""
    values = {}
    try:
        with open(path, encoding="utf-8") as handle:
            for raw in handle:
                line = raw.strip()
                if line and not line.startswith("#") and "=" in line:
                    key, value = line.split("=", 1)
                    values[key.strip()] = value.strip()
    except FileNotFoundError:
        pass
    return values


def configured_names(values):
    return [name for name, env_key in PROVIDERS if values.get(env_key)]


def write_env(values, path=ENV_PATH):
    """Write .env atomically with 0600 permissions where supported."""
    lines = [
        "# Wild Escape backend keys — local demo laptop only.",
        "# NEVER commit this file. NEVER paste keys in chat or frontend code.",
    ]
    for _, env_key in PROVIDERS:
        if values.get(env_key):
            lines.append(f"{env_key}={values[env_key]}")
    # Preserve any non-provider settings the user already had.
    for key, value in values.items():
        if key not in {env_key for _, env_key in PROVIDERS} and value:
            lines.append(f"{key}={value}")
    tmp_path = path + ".tmp"
    fd = os.open(tmp_path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    try:
        os.write(fd, ("\n".join(lines) + "\n").encode("utf-8"))
    finally:
        os.close(fd)
    os.replace(tmp_path, path)
    try:
        os.chmod(path, 0o600)
    except OSError:
        pass  # e.g. Windows: permissions model differs; file stays local.


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    existing = read_existing()
    if "--check" in argv:
        names = configured_names(existing)
        print("Providers configured in .env: " + (", ".join(names) if names else "none"))
        print("Detector and offline assistant work with no key.")
        return 0
    print("Wild Escape key setup (masked input; values are never shown).")
    print("Provider order: Groq -> Gemini -> NVIDIA NIM -> OpenRouter -> Offline.")
    print("Press Enter to skip a provider or keep its existing key.\n")
    values = dict(existing)
    for name, env_key in PROVIDERS:
        state = "already configured, Enter keeps it" if existing.get(env_key) else "not configured"
        entered = getpass.getpass(f"{name} API key ({state}): ").strip()
        if entered:
            values[env_key] = entered
    write_env(values)
    names = configured_names(values)
    print("\nSaved to repo-root .env (gitignored, restricted permissions where supported).")
    print("Providers configured: " + (", ".join(names) if names else "none"))
    print("Now run: python3 backend/app.py")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
