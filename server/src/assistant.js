/* Grounded assistant: Groq -> Gemini -> NVIDIA NIM -> OpenRouter -> offline.
   Keys only from server/.env. Never returned, logged or leaked in errors. */
const PROVIDERS = [
  { name: 'Groq', env: 'GROQ_API_KEY', model: () => process.env.GROQ_MODEL || 'llama-3.3-70b-versatile', url: 'https://api.groq.com/openai/v1/chat/completions' },
  { name: 'Gemini', env: 'GEMINI_API_KEY', model: () => process.env.GEMINI_MODEL || 'gemini-2.0-flash', gemini: true },
  { name: 'NVIDIA NIM', env: 'NVIDIA_API_KEY', model: () => process.env.NVIDIA_MODEL || 'meta/llama-3.1-70b-instruct', url: 'https://integrate.api.nvidia.com/v1/chat/completions' },
  { name: 'OpenRouter', env: 'OPENROUTER_API_KEY', model: () => process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free', url: 'https://openrouter.ai/api/v1/chat/completions' }
];
const cooldown = {};
const configured = () => PROVIDERS.filter(p => process.env[p.env]).map(p => p.name);
const SYSTEM = 'You are Wild Escape Assistant for Nepal conservation. Answer only from this grounded context and known dataset facts: Nepal tree-cover loss 52,133 ha 2001-2024 (GFW), agriculture 23,320 ha, wildfire 4,845 ha, peak 2009 5,028 ha; forest share 40.10% 1990 to 43.71% 2025 (FAO); temperature anomaly +0.87C in 2024; GBIF 1,142 occurrence points (records, not population); 6 species, 13 habitats, 75 districts. Detector risk = 0.24 heat + 0.14 rain + 0.20 forest + 0.10 water + 0.10 elevation + 0.10 threats + 0.12 scenario. SAFE <45, WARNING 45-69, CRITICAL >=70. Match % is prototype suitability ranking, not survival probability. Reply in the same language/script as the user (English, Roman Nepali, or Devanagari Nepali). Be concise, honest about simulated vs observed.';

function offlineAnswer(question, context) {
  const q = String(question || '').toLowerCase();
  const nepali = /[\u0900-\u097F]/.test(q);
  const roman = /\b(kina|cha|chha|kasari|kati|jangal|harayo|nepalma|bhan|garne|ramro)\b/.test(q);
  const ctx = String(context || '');
  if (/forest|jangal|deforest|जङ्गल/.test(q)) {
    if (nepali) return 'नेपालमा २००१–२०२४ मा ५२,१३३ हेक्टर रूख आवरण हरायो (Global Forest Watch)। कृषि कारणले २३,३२० हेक्टर र डढेलोले ४,८४५ हेक्टर। रूख आवरण हराउनु भनेको सधैं वन विनाश होइन।';
    if (roman) return 'Nepalma 2001–2024 ma 52,133 hectare tree cover harayo (Global Forest Watch). Agriculture bata 23,320 ha, wildfire bata 4,845 ha. Tree cover loss bhaneko sadhai deforestation hoina.';
    return 'Nepal lost 52,133 hectares of tree cover from 2001 to 2024 (Global Forest Watch via Our World in Data): 23,320 ha agriculture-driven, 4,845 ha wildfire-driven, peak year 2009 at 5,028 ha. Tree cover loss is not automatically deforestation.';
  }
  if (/warm|temperature|climate|तापक्रम/.test(q)) return 'Nepal\'s temperature anomaly rose from −0.02°C in 2001 to +0.87°C in 2024 and +0.96°C in 2025 (Our World in Data). NASA POWER points show Sagarmatha warming about +0.22°C per decade. Hotter years correlate with wildfire forest loss (r = 0.49) — correlation, not proof of causation.';
  if (/critical|kina|why|किन|खतरा/.test(q)) {
    const detail = ctx || 'Red Panda in Langtang National Park: CRITICAL 72/100 under the demo scenario (+3°C, −30% rainfall, 40% forest loss). Top alternative Makalu Barun 86% SAFE.';
    if (roman) return 'Yo simulated scenario ma ' + detail + ' Sabai bhanda thulo dabab forest ra heat stress ho. Alternative habitat herna Alternatives page kholnuhos.';
    if (nepali) return 'यो सिमुलेटेड परिदृश्यमा: ' + detail + ' सबैभन्दा ठूलो दबाब वन र ताप तनाव हो। विकल्प हेर्न Alternatives पेज खोल्नुहोस्।';
    return 'Under this simulated scenario: ' + detail + ' The strongest stresses are forest-cover loss and heat. Open Alternatives for the ranked refuges.';
  }
  if (/alternative|makalu|refuge|suitable|ramro/.test(q)) return (ctx ? ctx + ' ' : '') + 'Alternatives are ranked by match % under the same scenario — a prototype suitability ranking combining risk, known-habitat evidence and elevation fit, not a survival probability.';
  if (/match|risk score|difference/.test(q)) return 'Risk score (0–100) measures ecological stress in the selected habitat: SAFE below 45, WARNING 45–69, CRITICAL 70+. Match % ranks alternative habitats by suitability under the same scenario. Match is a prototype ranking, not survival probability.';
  if (/how|model|formula|method/.test(q)) return 'Detector AI: risk = 0.24·heat + 0.14·rain + 0.20·forest + 0.10·water + 0.10·elevation + 0.10·threats + 0.12·scenario intensity. SAFE <45, WARNING 45–69, CRITICAL ≥70, with hard ecological limits. Prototype test accuracy 91.89% — not field-validated.';
  if (/red panda|रातो पाण्डा|rato panda/.test(q)) return nepali ? 'रातो पाण्डा (Ailurus fulgens, Endangered) लाई २,२००–४,३०० मिटरमा चिसो बाँस वन, ≥१,५०० मिमी वर्षा र ≥४५% वन चाहिन्छ (प्रोटोटाइप प्रोफाइल)। GBIF नेपाल रेकर्ड: ३५ — रेकर्ड हो, जनसंख्या होइन।' : roman ? 'Red Panda (Ailurus fulgens, Endangered) lai 2,200–4,300m ma chiso bamboo forest, kamti ma 1,500mm rainfall ra 45% forest chahinchha (prototype profile). GBIF Nepal records: 35 — records ho, population hoina.' : 'Red Panda (Ailurus fulgens, Endangered) needs cool bamboo forest at 2,200–4,300 m, ≥1,500 mm rainfall and ≥45% forest cover in our prototype profile. GBIF Nepal records: 35 — records, not population size.';
  if (/tiger/.test(q)) return 'Bengal Tiger (Endangered) lives mainly in Terai parks — Chitwan, Bardia, Parsa, Banke, Shuklaphanta. GBIF Nepal records: 316.';
  if (/snow leopard/.test(q)) return 'Snow Leopard (Vulnerable) lives above 3,000 m. Only 12 GBIF Nepal records in our dataset — hard to observe, not a population count.';
  if (/rhino/.test(q)) return 'Greater One-horned Rhino (Vulnerable) grazes Terai floodplain grasslands, recovered in Chitwan and Bardia. GBIF Nepal records: 803.';
  if (/data|source|dataset/.test(q)) return 'Sources: Global Forest Watch/OWID forest loss, FAO forest share, GBIF occurrences (1,142 points), NASA POWER climate, geoBoundaries (75 districts), temperature anomaly (OWID). WDPA/ICIMOD/WorldClim are pending and marked unavailable. See Methodology.';
  if (/ranger|action|garne|protect/.test(q)) return 'Ranger actions for CRITICAL: alert the ranger team, protect the remaining corridor, prepare an alternative-habitat plan, increase fire/flood/encroachment patrols, monitor species movement weekly. The Report page generates a printable handout.';
  return 'I can explain the current result, alternatives, forest loss, warming, species, methodology and data sources — in English, Roman Nepali or Devanagari. Try: "Why is this habitat critical?" or "red panda kina critical cha?"';
}

async function callProvider(p, question, context, history) {
  const key = process.env[p.env];
  const messages = [{ role: 'system', content: SYSTEM + (context ? ' Current prediction: ' + context : '') },
    ...(history || []).slice(-6).map(h => ({ role: h.role === 'user' ? 'user' : 'assistant', content: String(h.content || '').slice(0, 1000) })),
    { role: 'user', content: question }];
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    let res;
    if (p.gemini) {
      res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + p.model() + ':generateContent', {
        method: 'POST', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: messages[0].content }] }, contents: messages.slice(1).map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] })) })
      });
      if (!res.ok) throw new Error('provider ' + res.status);
      const d = await res.json();
      return d.candidates[0].content.parts.map(x => x.text).join('');
    }
    res = await fetch(p.url, {
      method: 'POST', signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({ model: p.model(), messages, temperature: 0.4, max_tokens: 700 })
    });
    if (!res.ok) throw new Error('provider ' + res.status);
    const d = await res.json();
    return d.choices[0].message.content;
  } finally { clearTimeout(timer); }
}

async function ask(question, context, history) {
  for (const p of PROVIDERS) {
    if (!process.env[p.env]) continue;
    if (cooldown[p.name] && Date.now() < cooldown[p.name]) continue;
    try {
      const answer = await callProvider(p, question, context, history);
      if (answer) return { answer, provider: p.name, offline: false, sources: [] };
    } catch (e) { cooldown[p.name] = Date.now() + 60000; }
  }
  return { answer: offlineAnswer(question, context), provider: 'Offline grounded assistant', offline: true, sources: [] };
}
module.exports = { ask, offlineAnswer, configured, PROVIDERS };
