/* Wild Escape assistant chat: POST /api/chat only (keys stay in backend).
   Offline fallback answers from verified local facts, bilingual. */
window.WE = window.WE || {};
WE.Chat = (function () {
  'use strict';
  function offlineAnswer(question, state) {
    var q = String(question || '').toLowerCase();
    var r = state && state.result;
    var alt = state && state.alternatives && state.alternatives[0];
    var nepali = /[\u0900-\u097F]/.test(q);
    var roman = /\b(kina|cha|chha|kasari|kati|jungle|jangal|harayo|nepalma|bhan|garne)\b/.test(q);
    if (q.indexOf('forest') > -1 || q.indexOf('jangal') > -1 || q.indexOf('जङ्गल') > -1 || q.indexOf('deforest') > -1) {
      if (nepali) return 'नेपालमा २००१–२०२४ मा ५२,१३३ हेक्टर रूख आवरण हरायो (Global Forest Watch)। कृषि कारणले २३,३२० हेक्टर र डढेलोले ४,८४५ हेक्टर। रूख आवरण हराउनु भनेको सधैं वन विनाश होइन।';
      if (roman) return 'Nepalma 2001–2024 ma 52,133 hectare tree cover harayo (Global Forest Watch). Agriculture bata 23,320 ha, wildfire bata 4,845 ha. Tree cover loss bhaneko sadhai deforestation hoina.';
      return 'Nepal lost 52,133 hectares of tree cover from 2001 to 2024 (Global Forest Watch via Our World in Data): 23,320 ha agriculture-driven and 4,845 ha wildfire-driven. The peak year was 2009 at 5,028 ha. Tree cover loss is not automatically deforestation.';
    }
    if (q.indexOf('warm') > -1 || q.indexOf('temperature') > -1 || q.indexOf('climate') > -1 || q.indexOf('तापक्रम') > -1) {
      return 'Nepal\'s temperature anomaly rose from −0.02°C in 2001 to +0.87°C in 2024 (Our World in Data). NASA POWER points show Sagarmatha warming about +0.22°C per decade. Hotter years correlate with more wildfire forest loss (r = 0.49) — correlation, not proof of causation.';
    }
    if (q.indexOf('match') > -1 || q.indexOf('risk score') > -1 || q.indexOf('difference') > -1) {
      return 'Risk score (0–100) measures ecological stress for the selected habitat under your scenario: SAFE below 45, WARNING 45–69, CRITICAL 70+. Match % ranks alternative habitats by suitability under the same scenario. Match is a prototype ranking, not a probability of species survival.';
    }
    if (r && (q.indexOf('critical') > -1 || q.indexOf('kina') > -1 || q.indexOf('why') > -1 || q.indexOf('किन') > -1)) {
      var top = (r.reasons && r.reasons[0]) || {};
      if (roman) return state.species + ' ' + state.habitat + ' ma ' + r.status + ' cha, risk score ' + r.riskScore + '/100, yo simulated scenario ma. Sabai bhanda thulo dabab ' + String(top.factor || 'forest stress').toLowerCase() + ' ho.' + (alt ? ' Sabai bhanda ramro alternative ' + alt.habitat + ' ho, ' + alt.matchPct + '% match (' + alt.status + ').' : '');
      if (nepali) return state.species + ' ' + state.habitat + ' मा ' + r.status + ' छ, जोखिम ' + r.riskScore + '/100 (सिमुलेटेड परिदृश्य)।' + (alt ? ' उत्तम विकल्प ' + alt.habitat + ' हो, ' + alt.matchPct + '% म्याच।' : '');
      return r.explanation || (state.species + ' in ' + state.habitat + ' is ' + r.status + ' at ' + r.riskScore + '/100 under this simulated scenario.');
    }
    if (alt && (q.indexOf('alternative') > -1 || q.indexOf('makalu') > -1 || q.indexOf('refuge') > -1 || q.indexOf('suitable') > -1)) {
      return alt.habitat + ' ranks first with ' + alt.matchPct + '% match and ' + alt.status + ' status (risk ' + alt.riskScore + '/100) under the same scenario for ' + state.species + '. ' + (alt.explanation || 'It combines lower ecological stress, elevation fit and known-habitat evidence.') + ' Match is a suitability ranking, not survival probability.';
    }
    if (q.indexOf('how') > -1 || q.indexOf('model') > -1 || q.indexOf('formula') > -1 || q.indexOf('method') > -1) {
      return 'Wild Escape Detector AI combines seven stresses: risk = 0.24·heat + 0.14·rain + 0.20·forest + 0.10·water + 0.10·elevation + 0.10·threats + 0.12·scenario intensity. SAFE <45, WARNING 45–69, CRITICAL ≥70, with hard ecological limits. See Methodology for datasets and limitations.';
    }
    if (q.indexOf('red panda') > -1) return 'Red Panda (Ailurus fulgens, Endangered) needs cool bamboo forest at 2,200–4,300 m, at least 1,500 mm rainfall and 45% forest cover in our prototype profile. GBIF holds 35 Nepal occurrence records in our dataset — records, not population size.';
    if (q.indexOf('tiger') > -1) return 'Bengal Tiger (Panthera tigris tigris, Endangered) lives mainly in Terai parks — Chitwan, Bardia, Parsa, Banke, Shuklaphanta. GBIF Nepal records in our dataset: 316.';
    if (q.indexOf('snow leopard') > -1) return 'Snow Leopard (Panthera uncia, Vulnerable) lives above 3,000 m. Only 12 GBIF Nepal records are in our dataset, reflecting how hard the species is to observe, not a population count.';
    if (q.indexOf('data') > -1 || q.indexOf('source') > -1) return 'Sources: Global Forest Watch/OWID forest loss, FAO forest share, GBIF occurrences (1,142 map points), NASA POWER climate, geoBoundaries Nepal boundaries (75 districts), Open-Meteo/ERA5. Full provenance is on the Methodology page.';
    return 'I can explain the current result, alternatives, forest loss, warming, species, methodology and data sources — in English, Roman Nepali or Devanagari. Try: "Why is this habitat critical?" or "red panda kina critical cha?"';
  }
  function ask(question, state) {
    var context = '';
    if (state && state.result) {
      context = state.species + ' in ' + state.habitat + ': ' + state.result.status + ' ' + state.result.riskScore + '/100. Scenario +' +
        state.scenario.tempRise + 'C, rain ' + state.scenario.rainChange + '%, forest loss ' + state.scenario.forestLoss + '%.' +
        (state.alternatives && state.alternatives[0] ? ' Top alternative ' + state.alternatives[0].habitat + ' ' + state.alternatives[0].matchPct + '% ' + state.alternatives[0].status + '.' : '');
    }
    return fetch('/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: question, context: context, history: (state && state.chatHistory || []).slice(-6) })
    }).then(function (res) {
      if (!res.ok) throw new Error('chat API ' + res.status);
      return res.json();
    }).then(function (data) {
      return { answer: data.answer, provider: data.provider || 'Backend assistant', offline: !!data.offline, sources: data.sources || [] };
    }).catch(function () {
      return { answer: offlineAnswer(question, state), provider: 'Offline grounded assistant (local)', offline: true, sources: [] };
    });
  }
  return { ask: ask, offlineAnswer: offlineAnswer };
})();
