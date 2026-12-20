"""Assistant evaluation runner (offline, deterministic, no network).

Run:  python3 backend/eval_assistant.py
Forces the offline grounded assistant by clearing provider keys in this
process only, then checks judge-style questions (English, Roman Nepali,
Devanagari) for expected key facts.  Exits non-zero on any failure.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

for _key in ("GROQ_API_KEY", "GEMINI_API_KEY", "NVIDIA_API_KEY", "OPENROUTER_API_KEY"):
    os.environ.pop(_key, None)

import assistant  # noqa: E402


def run():
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assistant_eval.json")
    cases = json.load(open(path, encoding="utf-8"))
    passed, failures = 0, []
    for case in cases:
        result = assistant.chat(case["question"], case.get("context", ""))
        answer = result["answer"].lower()
        ok = True
        for expected in case.get("expect_all", []):
            if expected.lower() not in answer:
                ok = False
        if case.get("expect_any") and not any(
                expected.lower() in answer for expected in case["expect_any"]):
            ok = False
        if ok:
            passed += 1
        else:
            failures.append((case["question"], result["answer"][:240]))
    print(f"Assistant eval: {passed}/{len(cases)} passed "
          f"({passed / len(cases) * 100:.1f}%) — offline grounded assistant")
    for question, answer in failures:
        print(f"FAIL: {question}\n  -> {answer}")
    return 0 if not failures else 1


if __name__ == "__main__":
    raise SystemExit(run())
