/* Assistant chat: backend LLM router first, offline FAQ fallback. */
window.WE = window.WE || {};
WE.Chat = (function () {
  'use strict';
  var FAQ = [
    [['red panda'], 'Red pandas live in cool eastern Himalayan forests at 2,200–4,300 m and are heat-sensitive. Warming pushes their habitat uphill. GBIF holds 35 Nepal occurrence records in our dataset.'],
    [['tiger'], 'Bengal tigers live mainly in Terai parks: Chitwan, Bardia, Parsa, Banke and Shuklaphanta. Forest loss, encroachment and flooding are the main risks.'],
    [['rhino'], 'Greater one-horned rhinos graze Terai floodplain grasslands in Chitwan, Bardia, Parsa and Shuklaphanta. GBIF holds 803 Nepal records, the most of our six species.'],
    [['elephant'], 'Asian elephants move through Terai forest corridors between Nepal and India. Corridor blockage and crop conflict are key threats.'],
    [['snow leopard'], 'Snow leopards live above 3,000 m. Sagarmatha warms about +0.22°C per decade in NASA POWER data, shrinking cold habitat.'],
    [['gharial'], 'Gharials are critically endangered river crocodiles needing clean water and sandy nesting banks in Chitwan, Bardia and Koshi Tappu.'],
    [['forest', 'deforestation', 'tree'], 'Nepal lost 52,133 hectares of tree cover from 2001 to 2024. Agriculture drove 23,320 ha and wildfire 4,845 ha. Loss in 2024 was 2,579 ha.'],
    [['climate', 'warming', 'temperature', 'global'], 'Nepal temperature anomaly rose from -0.02°C in 2001 to +0.87°C in 2024 and +0.96°C in 2025. Hotter years correlate with more wildfire forest loss (r = 0.49).'],
    [['alternative', 'where', 'move'], 'The Alternative Finder scores every other habitat under the same climate scenario and ranks safest matches, with bonuses for known habitat and correct elevation.'],
    [['how', 'work', 'model', 'detector', 'ai'], 'Detector AI scores heat, rainfall, forest, water, elevation and threats per species sensitivity, fully offline. This assistant adds open questions through a multi-provider router.'],
    [['data', 'source', 'dataset'], 'Sources: Global Forest Watch and Hansen forest loss via Our World in Data, FAO forest area, GBIF occurrences, geoBoundaries maps, NASA POWER and Open-Meteo climate.'],
    [['critical', 'risk', 'score'], 'Risk score combines six stress factors. SAFE is below 45, WARNING is 45–69 and CRITICAL is 70 or above. Hard ecological limits can push a habitat to critical.'],
    [['team', 'stallion'], 'Team Stallion built Wild Escape for the Himalayan White House Pre-Hackathon, theme AI for Climate Change.'],
    [['map', 'district'], 'The map shows 75 Nepal districts from geoBoundaries, 1,142 GBIF species points and 13 habitat markers coloured by current risk.']
  ];
  function offlineAnswer(question) {
    var q = String(question || '').toLowerCase();
    for (var i = 0; i < FAQ.length; i++) {
      var keys = FAQ[i][0];
      for (var j = 0; j < keys.length; j++) {
        if (q.indexOf(keys[j]) !== -1) return FAQ[i][1];
      }
    }
    return 'Ask me about red pandas, tigers, rhinos, elephants, snow leopards, gharials, forest loss, warming, alternatives, data sources, the map, or how the detector works.';
  }
  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function addMessage(role, text, provider) {
    var log = document.getElementById('chatLog');
    if (!log) return;
    var div = document.createElement('div');
    div.className = 'chat-msg ' + role;
    var who = role === 'user' ? 'You' : 'Wild Escape AI';
    div.innerHTML = '<span class="who">' + who + '</span>' +
      escapeHtml(text) +
      (provider ? '<span class="provider">via ' + escapeHtml(provider) + '</span>' : '');
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  }
  function showTyping() {
    var log = document.getElementById('chatLog');
    var div = document.createElement('div');
    div.className = 'typing';
    div.id = 'typingIndicator';
    div.innerHTML = '<i></i><i></i><i></i>';
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }
  function hideTyping() {
    var typing = document.getElementById('typingIndicator');
    if (typing) typing.remove();
  }
  async function ask(question, context) {
    addMessage('user', question);
    showTyping();
    var answer = null;
    var provider = 'Offline FAQ';
    try {
      var response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: question, context: context || '' })
      });
      if (response.ok) {
        var data = await response.json();
        answer = data.answer;
        provider = data.provider || provider;
      }
    } catch (error) {
      answer = null;
    }
    hideTyping();
    if (!answer) answer = offlineAnswer(question);
    addMessage('assistant', answer, provider);
    return { answer: answer, provider: provider };
  }
  return {
    ask: ask,
    offlineAnswer: offlineAnswer,
    addMessage: addMessage,
    escapeHtml: escapeHtml
  };
})();
