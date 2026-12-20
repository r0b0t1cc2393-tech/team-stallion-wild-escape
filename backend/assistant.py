"""Grounded Assistant AI.

"Training" here is honest grounding, not fine-tuning: a knowledge base
generated from real project data (build_knowledge.py) is retrieved by
keyword/TF scoring and injected into the LLM system prompt together with
the current prediction context.  With no API key, the same retrieval
composes the offline answer, so the assistant still answers judge
questions from facts instead of a small canned FAQ.
"""
import json
import math
import os
import re
from collections import Counter

from config import BACKEND_DIR
from data_service import DATA
from detector import ValidationError, predict_with_alternatives, validate_scenario
from providers import llm_chat

STOPWORDS = set(
    "the a an and or of to in for on is are was were be been what why how when where which who "
    "does do did can could should would tell me about please explain give show this that it its "
    "with from into than then there their they them you your our we i".split())

SYNONYMS = {
    "panda": ["red panda"], "tiger": ["bengal tiger"], "rhino": ["greater one-horned rhino"],
    "elephant": ["asian elephant"], "leopard": ["snow leopard"],
    "deforestation": ["forest loss", "tree cover"], "trees": ["forest", "tree cover"],
    "lose": ["forest loss"], "lost": ["forest loss"], "loss": ["forest loss"],
    "hotter": ["warming", "temperature"], "heat": ["heat stress", "temperature"],
    "rain": ["rainfall"], "move": ["alternative", "refuge"], "safer": ["alternative", "safe"],
    "score": ["risk score"], "critical": ["critical", "risk"], "data": ["dataset", "source"],
    "sources": ["dataset", "source"], "key": ["api key", "provider"],
    "keys": ["api key", "provider"], "trained": ["training", "detector ai"],
    "accuracy": ["limitation", "prototype"], "reliable": ["limitation", "prototype"],
    "rangers": ["ranger"], "actions": ["ranger", "action"],
}

# Roman Nepali markers + Devanagari detection for bilingual answers.
ROMAN_NEPALI_MARKERS = {
    "kina", "kasari", "kati", "kun", "kata", "kasto", "cha", "chha", "chhan",
    "bhayo", "bhako", "garnu", "garne", "parcha", "parxa", "huncha", "hunxa",
    "ramro", "thau", "basne", "banchha", "jogaune", "surakshit", "khatara",
    "jangal", "ban", "rukh", "harayo", "ghateko", "badheko", "tapkram",
    "barsat", "janawar", "pashu", "bataunuhos", "bhannuhos", "ke", "ho",
    "hola", "garna", "sakcha", "sakchha", "chahinchha", "chahinxa",
}
# Nepali (Roman + Devanagari) terms mapped to English retrieval terms.
NEPALI_TERMS = {
    "jangal": "forest loss", "ban": "forest", "rukh": "tree cover",
    "harayo": "forest loss", "ghateko": "loss", "tapkram": "temperature warming",
    "tato": "warming temperature", "khatara": "critical risk",
    "surakshit": "safe alternative", "thau": "habitat alternative",
    "kasari": "methodology formula how", "barsat": "rainfall",
    "pani": "water rainfall", "janawar": "species", "pashu": "species",
    "jogaune": "ranger action protect", "basne": "habitat",
    "वन": "forest", "जङ्गल": "forest loss", "जंगल": "forest loss",
    "रुख": "tree cover", "हरायो": "forest loss", "घटेको": "loss",
    "तापक्रम": "temperature warming", "तातो": "warming temperature",
    "खतरा": "critical risk", "सुरक्षित": "safe alternative",
    "ठाउँ": "habitat alternative", "कसरी": "methodology formula how",
    "वर्षा": "rainfall", "पानी": "water rainfall", "जनावर": "species",
    "जोगाउने": "ranger action protect", "बस्ने": "habitat",
    "किन": "why critical", "कति": "how much", "कुन": "which alternative",
    "कहाँ": "where alternative habitat",
}


def detect_language(question):
    """Return 'en', 'ne-roman' or 'ne-devanagari'."""
    text = str(question or "")
    if any("\u0900" <= ch <= "\u097f" for ch in text):
        return "ne-devanagari"
    words = set(re.findall(r"[a-z]+", text.lower()))
    strong = words & (ROMAN_NEPALI_MARKERS - {"ke", "ho", "ban", "cha"})
    if len(strong) >= 1 or len(words & ROMAN_NEPALI_MARKERS) >= 2:
        return "ne-roman"
    return "en"


OFF_TOPIC_HINTS = [
    "capital of", "cricket", "football", "movie", "song", "recipe", "homework",
    "write a poem", "stock price", "bitcoin", "president of", "translate",
]

_knowledge = None


def load_knowledge():
    global _knowledge
    if _knowledge is None:
        path = os.path.join(BACKEND_DIR, "assistant_knowledge.json")
        if os.path.exists(path):
            with open(path, encoding="utf-8") as handle:
                _knowledge = json.load(handle).get("chunks", [])
        else:
            # Regenerate in memory so a fresh checkout still works.
            import build_knowledge
            _knowledge = build_knowledge.build()["chunks"]
    return _knowledge


def _tokens(text):
    return [t for t in re.findall(r"[a-z0-9]+", str(text).lower())
            if t not in STOPWORDS and len(t) > 1]


def retrieve(question, limit=4):
    """Keyword/TF retrieval over knowledge chunks."""
    query = str(question).lower()
    expanded = list(_tokens(query))
    for word, phrases in SYNONYMS.items():
        if word in query:
            for phrase in phrases:
                expanded.extend(_tokens(phrase))
    for term, english in NEPALI_TERMS.items():
        if term in query:
            expanded.extend(_tokens(english))
    query_tf = Counter(expanded)
    scored = []
    for chunk in load_knowledge():
        title_tags = (chunk["title"] + " " + " ".join(chunk.get("tags", []))).lower()
        body_tf = Counter(_tokens(chunk["text"]))
        score = 0.0
        for token, qcount in query_tf.items():
            if token in title_tags:
                score += 3.0 * qcount
            if token in body_tf:
                score += (1.0 + math.log(body_tf[token])) * qcount
        # Exact phrase/tag hits are strong signals (species/habitat names).
        for tag in chunk.get("tags", []):
            if len(tag) > 3 and tag in query:
                score += 8.0
        if chunk["title"].lower() in query:
            score += 8.0
        # Dataset-metadata chunks answer "what are your sources", not
        # factual questions; keep them below fact chunks otherwise.
        if chunk["id"].startswith("dataset_") and not any(
                word in query for word in ("dataset", "source", "publisher", "where did")):
            score *= 0.35
        if score > 0:
            scored.append((score, chunk))
    scored.sort(key=lambda item: -item[0])
    return [chunk for _, chunk in scored[:limit]]


def _context_prediction(context):
    """Normalise chat context into a real prediction when possible."""
    if isinstance(context, dict):
        species = context.get("species")
        habitat = context.get("habitat")
        if species and habitat:
            try:
                scenario = validate_scenario(context)
                return predict_with_alternatives(species, habitat, scenario)
            except ValidationError:
                return None
        result = context.get("result") or context.get("prediction")
        if isinstance(result, dict):
            return _context_prediction(result)
    return None


def _context_text(context, prediction):
    if prediction:
        top = prediction["alternatives"][0] if prediction.get("alternatives") else None
        text = (
            f"Current prediction context: {prediction['species']} in {prediction['habitat']} is "
            f"{prediction['status']} with risk {prediction['risk_score']}/100 under scenario "
            f"{prediction['scenario']}. Future: {prediction['future_temp_c']}°C, "
            f"{prediction['future_rain_mm']} mm rain, {prediction['future_forest_pct']}% forest. "
            f"Top stresses: " + ", ".join(
                f"{r['factor']} {r['stress']}" for r in prediction["reasons"][:3]) + "."
        )
        if top:
            text += (f" Best alternative: {top['habitat']} {top['match_pct']}% match, "
                     f"{top['status']}, risk {top['risk_score']}/100.")
        return text
    if isinstance(context, str) and context.strip():
        return "Current prediction context (from the app): " + context.strip()[:1000]
    return ""


def system_prompt(question, context, prediction, chunks):
    facts = "\n".join(
        f"- [{chunk['label']}; source: {chunk['source']}] {chunk['text']}"
        for chunk in chunks)
    return (
        "You are the Wild Escape assistant for Team Stallion's Nepal Critical Habitat Detector "
        "and Alternative Finder. Answer only about Wild Escape, Nepal wildlife, habitats, forest "
        "loss, climate data, the detector method, alternatives, ranger actions and datasets. "
        "Use only the grounded facts below and the prediction context; if the facts do not "
        "support an answer, say you do not know instead of inventing. Distinguish observed data, "
        "prototype estimates and simulated scenarios, and cite the source in the answer where "
        "relevant. Never present GBIF occurrence records as population size or real-time "
        "locations, never present match score as survival probability, and never claim the "
        "prototype is an official alert system. Keep answers clear and concise for hackathon "
        "judges and rangers. LANGUAGE: detect the user's language and answer in the same "
        "language and script — English, Roman Nepali (e.g. 'red panda kina critical cha?') or "
        "Devanagari Nepali. Keep source names and labels (Observed dataset / Prototype "
        "estimate / Simulated scenario) clear and unchanged.\n\n"
        + (_context_text(context, prediction) + "\n\n" if _context_text(context, prediction) else "")
        + "Grounded facts:\n" + facts
    )


def _is_off_topic(question, chunks):
    query = question.lower()
    if any(hint in query for hint in OFF_TOPIC_HINTS):
        return True
    return not chunks


def bilingual_answer(question, prediction, chunks, language):
    """Roman Nepali / Devanagari answers for core intents; None to fall back."""
    if language == "en":
        return None
    dev = language == "ne-devanagari"
    query = question.lower()
    stats = DATA.stats()["computed"]
    forest, anomaly = stats["tree_cover_loss"], stats["temperature_anomaly"]

    def pick(roman, devanagari):
        return devanagari if dev else roman

    # Why critical / current result (uses live prediction or demo).
    if prediction and "ranger" not in query and any(w in query for w in
                          ("kina", "critical", "khatara", "किन", "खतरा", "risk")):
        top, second = prediction["reasons"][0], prediction["reasons"][1]
        alt = prediction["alternatives"][0] if prediction.get("alternatives") else None
        answer = pick(
            f"{prediction['species']} {prediction['habitat']} ma {prediction['status']} cha, "
            f"risk score {prediction['risk_score']}/100, yo simulated scenario ma. Sabai bhanda "
            f"thulo dabab {top['factor'].lower()} ({top['stress']}) ho, tespachhi "
            f"{second['factor'].lower()} ({second['stress']}). Bhawisya ko awastha: "
            f"{prediction['future_temp_c']}°C tapkram, {prediction['future_rain_mm']} mm barsat, "
            f"{prediction['future_forest_pct']}% jangal (prototype profile bata). SAFE 45 bhanda "
            "kam, WARNING 45-69, CRITICAL 70 wa mathi ho.",
            f"{prediction['species']} {prediction['habitat']} मा {prediction['status']} छ, "
            f"जोखिम स्कोर {prediction['risk_score']}/100, यो simulated scenario मा। सबैभन्दा "
            f"ठूलो दबाब {top['factor'].lower()} ({top['stress']}) हो, त्यसपछि "
            f"{second['factor'].lower()} ({second['stress']})। भविष्यको अवस्था: "
            f"{prediction['future_temp_c']}°C तापक्रम, {prediction['future_rain_mm']} mm वर्षा, "
            f"{prediction['future_forest_pct']}% वन (prototype profile बाट)। SAFE ४५ भन्दा कम, "
            "WARNING ४५-६९, CRITICAL ७० वा माथि हो।")
        if alt:
            answer += pick(
                f" Sabai bhanda ramro alternative thau {alt['habitat']} ho, "
                f"{alt['match_pct']}% match ({alt['status']}, risk {alt['risk_score']}/100). "
                "Match score suitability ranking matra ho, banchne sambhawana hoina.",
                f" सबैभन्दा राम्रो alternative ठाउँ {alt['habitat']} हो, "
                f"{alt['match_pct']}% match ({alt['status']}, risk {alt['risk_score']}/100)। "
                "Match score suitability ranking मात्र हो, बाँच्ने सम्भावना होइन।")
        return answer
    # Alternatives.
    if prediction and any(w in query for w in
                          ("alternative", "kun thau", "kata", "surakshit", "कुन", "कहाँ", "सुरक्षित")):
        alts = prediction.get("alternatives", [])
        if alts:
            listing = "; ".join(f"{i + 1}. {a['habitat']} {a['match_pct']}% match, {a['status']}"
                                 for i, a in enumerate(alts))
            return pick(
                f"{prediction['species']} ko lagi ustai scenario ma ranked alternative thau haru: "
                f"{listing}. Match score prototype suitability ranking ho, banchne sambhawana hoina.",
                f"{prediction['species']} का लागि उस्तै scenario मा ranked alternative ठाउँहरू: "
                f"{listing}। Match score prototype suitability ranking हो, बाँच्ने सम्भावना होइन।")
    # Forest loss.
    if any(w in query for w in ("jangal", "harayo", "forest", "वन", "जङ्गल", "जंगल", "हरायो")):
        return pick(
            f"Nepal ma 2001 dekhi 2024 samma {forest['total_ha_2001_2024']:,} hectare jangal "
            f"(rukh chhop) harayo. Krishi le {forest['agriculture_ha_2001_2024']:,} hectare ra "
            f"dadelole {forest['wildfire_ha_2001_2024']:,} hectare ghatayo. Sabai bhanda dherai "
            f"harayeko barsa {forest['peak_year']} ho ({forest['peak_ha']:,} hectare). Rukh chhop "
            "harayeko bhaneko sadhai deforestation hoina. Source: Global Forest Watch / Our "
            "World in Data (observed dataset).",
            f"नेपालमा २००१ देखि २०२४ सम्म {forest['total_ha_2001_2024']:,} हेक्टर रुख छोप "
            f"हरायो। कृषिले {forest['agriculture_ha_2001_2024']:,} हेक्टर र डढेलोले "
            f"{forest['wildfire_ha_2001_2024']:,} हेक्टर घटायो। सबैभन्दा धेरै हराएको वर्ष "
            f"{forest['peak_year']} हो ({forest['peak_ha']:,} हेक्टर)। रुख छोप हराएको भनेको "
            "सधैं deforestation होइन। Source: Global Forest Watch / Our World in Data "
            "(observed dataset)।")
    # Warming.
    if any(w in query for w in ("tapkram", "tato", "warming", "climate", "तापक्रम", "तातो")):
        return pick(
            f"Nepal ko tapkram anomaly 2001 ma {anomaly['c_2001']}°C bata badhera 2024 ma "
            f"+{anomaly['c_2024']}°C ra 2025 ma +{anomaly['c_2025']}°C bhayo. Himali thau ma "
            "Sagarmatha karib +0.22°C prati dashak ra Kanchenjunga +0.20°C prati dashak tato "
            "hudai cha (NASA POWER). +3°C scenario simulation matra ho, mapan gareko tapkram "
            "hoina. Source: Our World in Data; NASA POWER (observed dataset).",
            f"नेपालको तापक्रम anomaly २००१ मा {anomaly['c_2001']}°C बाट बढेर २०२४ मा "
            f"+{anomaly['c_2024']}°C र २०२५ मा +{anomaly['c_2025']}°C भयो। हिमाली ठाउँमा "
            "सगरमाथा करिब +०.२२°C प्रति दशक र कञ्चनजङ्घा +०.२०°C प्रति दशक तातो हुँदै छ "
            "(NASA POWER)। +३°C scenario simulation मात्र हो, मापन गरेको तापक्रम होइन। "
            "Source: Our World in Data; NASA POWER (observed dataset)।")
    # Methodology / how it works.
    if any(w in query for w in ("kasari", "formula", "methodology", "कसरी", "काम गर्छ")):
        return pick(
            "Detector le risk score yesari hisab garcha: risk = 0.24 x heat + 0.14 x rain + "
            "0.20 x forest + 0.10 x water + 0.10 x elevation + 0.10 x threats + 0.12 x scenario. "
            "SAFE 45 bhanda kam, WARNING 45-69, CRITICAL 70 wa mathi. Alternative Finder le ustai "
            "scenario ma aru sabai thau test garera match score anusar rank garcha. Yo prototype "
            "model ho, official alert system hoina.",
            "Detector ले risk score यसरी हिसाब गर्छ: risk = 0.24 x heat + 0.14 x rain + "
            "0.20 x forest + 0.10 x water + 0.10 x elevation + 0.10 x threats + 0.12 x scenario। "
            "SAFE ४५ भन्दा कम, WARNING ४५-६९, CRITICAL ७० वा माथि। Alternative Finder ले उस्तै "
            "scenario मा अरू सबै ठाउँ test गरेर match score अनुसार rank गर्छ। यो prototype "
            "model हो, official alert system होइन।")
    # Ranger actions.
    if any(w in query for w in ("ranger", "jogaune", "garnu parcha", "जोगाउने", "गर्नुपर्छ")):
        return pick(
            "CRITICAL bhaye ranger team lai khabar garne, baki jangal corridor jogaune, "
            "alternative thau ko suraksha yojana banaune, aago/badhi/atikraman patrol badhaune ra "
            "field ma gayera jaanch garne. WARNING bhaye monthly monitoring ra rukh ropne kaam "
            "suru garne. SAFE bhaye niyamit monitoring jari rakhne. Yi prototype sujhab hun, "
            "sarkari nirdeshan hoinan.",
            "CRITICAL भए ranger team लाई खबर गर्ने, बाँकी जङ्गल corridor जोगाउने, alternative "
            "ठाउँको सुरक्षा योजना बनाउने, आगो/बाढी/अतिक्रमण patrol बढाउने र field मा गएर "
            "जाँच गर्ने। WARNING भए monthly monitoring र रुख रोप्ने काम सुरु गर्ने। SAFE भए "
            "नियमित monitoring जारी राख्ने। यी prototype सुझाव हुन्, सरकारी निर्देशन होइनन्।")
    # Species summary from profile data.
    for species in DATA.species:
        if species["species"].lower() in query or species["species"].split()[-1].lower() in query:
            return pick(
                f"{species['species']} ({species['scientific_name']}) ko lagi prototype awashyakta: "
                f"tapkram {species['temp_min_c']:g}-{species['temp_max_c']:g}°C, uchai "
                f"{species['elev_min_m']:g}-{species['elev_max_m']:g} m, kamtima "
                f"{species['rain_min_mm']:g} mm barsat ra {species['forest_min_pct']:g}% jangal. "
                f"Chininie thau haru: {', '.join(species['known_habitats'])}. GBIF ma Nepal bata "
                f"{species['gbif_nepal_records']} occurrence record chan; record bhaneko janawar "
                "ko sankhya hoina. Source: prototype species profile; GBIF.",
                f"{species['species']} ({species['scientific_name']}) का लागि prototype आवश्यकता: "
                f"तापक्रम {species['temp_min_c']:g}-{species['temp_max_c']:g}°C, उचाइ "
                f"{species['elev_min_m']:g}-{species['elev_max_m']:g} m, कम्तिमा "
                f"{species['rain_min_mm']:g} mm वर्षा र {species['forest_min_pct']:g}% वन। "
                f"चिनिने ठाउँहरू: {', '.join(species['known_habitats'])}। GBIF मा नेपालबाट "
                f"{species['gbif_nepal_records']} occurrence record छन्; record भनेको जनावरको "
                "सङ्ख्या होइन। Source: prototype species profile; GBIF।")
    # Graceful fallback: Nepali framing + grounded English fact.
    if chunks:
        return pick(
            "Yo bisaya ma mero grounded jankari yesto cha: " + chunks[0]["text"]
            + f" Source: {chunks[0]['source']} ({chunks[0]['label']}).",
            "यो विषयमा मेरो grounded जानकारी यस्तो छ: " + chunks[0]["text"]
            + f" Source: {chunks[0]['source']} ({chunks[0]['label']})।")
    return pick(
        "Ma Wild Escape, Nepal ka janawar, basasthan, jangal harayeko ra jalawayu data bare "
        "matra jawaf dina sakchu. Jankari nabhayeko kura ma banaudina.",
        "म Wild Escape, नेपालका जनावर, बासस्थान, जङ्गल हराएको र जलवायु data बारे मात्र जवाफ "
        "दिन सक्छु। जानकारी नभएको कुरा म बनाउँदिन।")


def offline_answer(question, context, prediction, chunks):
    language = detect_language(question)
    if language != "en":
        # Demo context so "red panda kina critical cha?" works with no
        # prediction context supplied by the frontend.
        effective = prediction
        if effective is None and any(w in question.lower() for w in
                                     ("red panda", "langtang", "kina", "रेड पान्डा")):
            effective = predict_with_alternatives(
                "Red Panda", "Langtang National Park",
                {"temp_rise": 3, "rain_change": -30, "forest_loss": 40,
                 "fire": 10, "flood": 0, "encroachment": 10})
        answer = bilingual_answer(question, effective, chunks, language)
        if answer:
            return answer
    query = question.lower()
    # Prediction-aware answers first: these must use live context, not chunks.
    if prediction and any(word in query for word in
                          ("why", "critical", "warning", "safe", "risk", "result", "explain")):
        top = prediction["reasons"][0]
        second = prediction["reasons"][1]
        answer = (
            f"{prediction['species']} in {prediction['habitat']} is {prediction['status']} "
            f"(risk {prediction['risk_score']}/100) under this simulated scenario. The strongest "
            f"stress is {top['factor'].lower()} ({top['stress']}), followed by "
            f"{second['factor'].lower()} ({second['stress']}). Future conditions are "
            f"{prediction['future_temp_c']}°C, {prediction['future_rain_mm']} mm rainfall and "
            f"{prediction['future_forest_pct']}% forest cover from the prototype profile. "
            + (" ".join(prediction["rules_applied"]) + " " if prediction["rules_applied"] else "")
            + "SAFE is below 45, WARNING 45-69 and CRITICAL 70 or above."
        )
        if prediction.get("alternatives"):
            alt = prediction["alternatives"][0]
            answer += (f" Best alternative is {alt['habitat']} at {alt['match_pct']}% match "
                       f"({alt['status']}, risk {alt['risk_score']}/100). Match is a suitability "
                       "ranking, not a survival probability.")
        return answer
    if prediction and any(word in query for word in ("alternative", "where", "move", "safer", "refuge")):
        alts = prediction.get("alternatives", [])
        if alts:
            listing = "; ".join(
                f"{i + 1}. {a['habitat']} {a['match_pct']}% match, {a['status']}, "
                f"risk {a['risk_score']}/100" for i, a in enumerate(alts))
            return (f"For {prediction['species']} under the same simulated scenario, ranked "
                    f"alternatives are: {listing}. {alts[0]['explanation']} Match score is a "
                    "prototype suitability ranking, not a probability of survival.")
    if "match" in query and "risk" in query:
        chunk = next((c for c in chunks if c["id"] == "alternative_method"), None)
        if chunk:
            return chunk["text"]
    if _is_off_topic(question, chunks):
        return (
            "I can only answer about Wild Escape, Nepal species and habitats, forest loss, "
            "climate data, the detector method, alternatives and ranger actions. I do not have "
            "grounded project data for that question, so I will not invent an answer. Try asking "
            "why Langtang is critical for red pandas, how much forest Nepal lost, or which "
            "alternative habitat ranks first."
        )
    # Compose from the best retrieved facts, with source attribution.
    selected = chunks[:2]
    # Avoid repeating near-duplicate species/habitat chunks.
    if len(selected) == 2 and selected[0]["id"].split("_")[0] == selected[1]["id"].split("_")[0] \
            and selected[0]["title"] != selected[1]["title"] \
            and not any(name.lower() in query for name in
                        [selected[0]["title"], selected[1]["title"]]):
        selected = selected[:1]
    answer = " ".join(chunk["text"] for chunk in selected)
    sources = []
    for chunk in selected:
        label = f"{chunk['source']} ({chunk['label']})"
        if label not in sources:
            sources.append(label)
    return answer + " Source: " + "; ".join(sources) + "."


def chat(question, context="", history=None):
    question = str(question or "").strip()
    if not question:
        raise ValidationError("question is required.", "question")
    if len(question) > 2000:
        raise ValidationError("question must be at most 2000 characters.", "question")
    if isinstance(context, str) and len(context) > 4000:
        context = context[:4000]
    history = history if isinstance(history, list) else []
    prediction = _context_prediction(context)
    chunks = retrieve(question, limit=4)
    # Always ground demo/context questions with the demo + method chunks.
    if prediction:
        ids = {c["id"] for c in chunks}
        for chunk in load_knowledge():
            if chunk["id"] in ("methodology_formula", "alternative_method") and chunk["id"] not in ids:
                chunks.append(chunk)
    result = llm_chat(system_prompt(question, context, prediction, chunks), question, history)
    if result is None:
        result = {
            "answer": offline_answer(question, context, prediction, chunks),
            "provider": "Offline grounded assistant",
            "offline": True,
        }
    result["sources"] = [
        {"id": chunk["id"], "title": chunk["title"], "source": chunk["source"],
         "label": chunk["label"]}
        for chunk in chunks[:4]
    ]
    result["grounded"] = True
    result["language"] = detect_language(question)
    return result
