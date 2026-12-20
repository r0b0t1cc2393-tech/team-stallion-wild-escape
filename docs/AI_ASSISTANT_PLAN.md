# Wild Escape — AI Assistant (Any-Answer) Plan

> **Current state (2026-12-20, supersedes older claims below):** Database is
> **Supabase** (Postgres) — create org/project at supabase.com, run
> `supabase/schema.sql` in the SQL Editor, copy Project URL + `anon` +
> `service_role` keys from Settings → API into `SETUP_KEYS.bat`
> (`service_role` is server-only, never in frontend/GitHub), then
> `npm run seed:supabase`. Verify `/api/health` (db: `supabase`) and
> `/api/health/providers`, or the Assistant **Test API keys** button.
> The Assistant is **API-only — no offline answers**: with no working key it
> returns an honest error (Detector still works locally). Multimodal:
> text Groq → Gemini → NVIDIA → OpenRouter; image Gemini → Groq → OpenRouter;
> video Gemini only. MongoDB and any offline-Assistant/FAQ text below is
> legacy history, not the current app. See README.md for full setup.

Requested by Aayush 2026-12-20: AI should answer any question about the project.

## Two AIs in one project (hybrid)
1. **Detector AI model through external API** — grounded ecological score from actual data + external AI API analysis (summary/drivers/refuge rationale/ranger actions/uncertainty, no invented numbers)
   Decision-tree classifier -> SAFE/WARNING/CRITICAL, risk score, reasons,
   alternative habitat ranking. This is the core hackathon AI.
2. **Assistant AI (LLM via API key, open Q&A)**
   Chat panel where judges/users ask anything about the project, species,
   habitats, climate or the current result, e.g. "Why is Langtang critical
   for red panda?" or "What should rangers do first?"

## How the assistant is "trained" for our project
We do not train a large language model from zero (impossible in a hackathon).
Instead:
- Use a pretrained LLM through an API (Gemini free tier or Groq free tier).
- Teach it our project with a system prompt + knowledge base (RAG-lite):
  project plan, species profiles, habitat data, data sources, and the live
  prediction result are injected into every answer.
- Rule: answer only about Wild Escape / Nepal wildlife / climate; if the
  data does not support an answer, say so instead of inventing facts.
- This is prompt + retrieval grounding, not fine-tuning. Fine-tuning is
  unnecessary cost/time for one day.

## Extra work needed (about 1.5-2 hours)
1. Aayush creates a free API key (Gemini: Google AI Studio; Groq: GroqCloud
   console, sign in with Google/GitHub). ~5 min, his account, his key.
2. Backend: POST /api/chat endpoint, reads key from .env, calls LLM,
   injects project knowledge + current prediction context. ~30 min.
3. Knowledge base file: docs + species/habitat summaries for grounding. ~20 min.
4. Frontend: chat panel with suggested questions. ~30 min.
5. Safety + fallback: .env in .gitignore, key never in GitHub/frontend/chat;
   if no working key, chat shows an honest API-key error (no offline answers) and detector still works.
6. Test judge-style questions and fix wrong answers. ~20 min.

## Security rules
- API key only in backend .env on the demo laptop. Never commit to GitHub
  (hackathon rule), never put in frontend code, never paste in chat.
- README names the AI API used, as hackathon rules require naming AI tools.

## Demo line for judges
"Two AIs: our detector predicts habitat risk locally, and our
assistant explains any result in plain language, grounded in our Nepal data."

## Multi-provider fallback router (Aayush plan, 2026-12-20)
Verdict: yes, with a cap of 4 providers to protect build/test time.
Order: 1 Groq (fast, free) -> 2 Gemini (free) -> 3 NVIDIA NIM (free prototyping,
OpenAI-compatible) -> 4 OpenRouter free models (emergency, 50 req/day free)
-> no offline fallback: honest error if all providers fail. Detector ecological score still shows if all AI APIs fail, with honest AI-unavailable message; no AI explanation is invented. Image: Gemini -> Groq -> OpenRouter. Video: Gemini only.
Router logic: try provider; on 429 rate-limit / 5xx / timeout, mark cooldown
and try next provider automatically; log which provider answered.
Groq, OpenRouter and NVIDIA NIM are OpenAI-compatible, so one code path with
different base_url + model + key. Gemini needs one small separate adapter.
Kiro (AWS) is an agentic coding IDE, not an app chat API, so it cannot be a
fallback provider inside Wild Escape; it can only help the team write code.
All keys live only in backend .env, never GitHub/frontend/chat.
