/* Editorial home helpers (Santorini-inspired layer, approved design).
   Greeting + habitat type labels used by app.js home screen. */
window.WE = window.WE || {};
WE.Editorial = (function () {
  'use strict';
  function greeting() {
    var h = new Date().getHours();
    if (h < 12) return 'Good morning, Ranger';
    if (h < 17) return 'Good afternoon, Ranger';
    return 'Good evening, Ranger';
  }
  function habitatType(h) {
    if (h.elevationM >= 3000) return 'High Himalaya';
    if (h.elevationM >= 1500) return 'Mountain forest';
    if (h.waterScore >= 90) return 'Wetland / floodplain';
    return 'Terai forest & grassland';
  }
  return { greeting: greeting, habitatType: habitatType };
})();
