/* Detector AI ported exactly from frontend/js/detector.js (same formula, hard limits, alternatives). */
/* Wild Escape detector AI.
   Offline ecological stress model. No API key required.
   Risk combines heat, rainfall, forest, water, elevation,
   fire/flood/encroachment threats and scenario intensity,
   weighted by species sensitivity. */
module.exports = function createDetector(DATA) {
  'use strict';

  function clamp(value, min, max) {
    var lo = min === undefined ? 0 : min;
    var hi = max === undefined ? 100 : max;
    return Math.max(lo, Math.min(hi, value));
  }

  function round(value, places) {
    var factor = Math.pow(10, places || 0);
    return Math.round(value * factor) / factor;
  }

  function findSpecies(name) {
    return DATA.species.find(function (species) {
      return species.name === name;
    });
  }

  function findHabitat(name) {
    return DATA.habitats.find(function (habitat) {
      return habitat.name === name;
    });
  }

  function validateScenario(scenario) {
    var clean = {};
    var limits = {
      tempRise: [0, 4],
      rainChange: [-50, 20],
      forestLoss: [0, 60],
      fire: [0, 50],
      flood: [0, 50],
      encroachment: [0, 50]
    };
    Object.keys(limits).forEach(function (key) {
      var value = Number(scenario && scenario[key]);
      if (!Number.isFinite(value)) {
        value = 0;
      }
      clean[key] = clamp(value, limits[key][0], limits[key][1]);
    });
    return clean;
  }

  function futureClimate(habitat, scenario) {
    return {
      tempC: habitat.meanTempC + scenario.tempRise,
      rainMm: habitat.rainfallMm * (1 + scenario.rainChange / 100),
      forestPct: habitat.forestCoverPct * (1 - scenario.forestLoss / 100)
    };
  }

  function heatStress(species, futureTempC) {
    var span = Math.max(1, species.tempMaxC - species.tempMinC);
    var stress;
    if (futureTempC > species.tempMaxC) {
      stress = 70 + (futureTempC - species.tempMaxC) * 12;
    } else if (futureTempC < species.tempMinC) {
      stress = 45 + (species.tempMinC - futureTempC) * 6;
    } else {
      var position = (futureTempC - species.tempMinC) / span;
      stress = position * position * 55;
    }
    return clamp(stress * species.heatSensitivity / 1.3);
  }

  function rainStress(species, futureRainMm, scenario) {
    if (futureRainMm < species.rainMinMm) {
      return clamp(
        (species.rainMinMm - futureRainMm) /
          Math.max(1, species.rainMinMm) * 190
      );
    }
    return clamp(-scenario.rainChange * 0.4);
  }

  function forestStress(species, futureForestPct, scenario) {
    if (species.forestMinPct > 0 && futureForestPct < species.forestMinPct) {
      return clamp(
        (species.forestMinPct - futureForestPct) /
          Math.max(1, species.forestMinPct) * 190
      );
    }
    return clamp(scenario.forestLoss * 0.55);
  }

  function waterStress(species, habitat, scenario) {
    return clamp(
      (species.waterNeed - habitat.waterScore) * 1.4 +
        Math.max(0, -scenario.rainChange) * 0.5
    );
  }

  function elevationStress(species, habitat) {
    if (habitat.elevationM < species.elevMinM) {
      return clamp((species.elevMinM - habitat.elevationM) / 25);
    }
    if (habitat.elevationM > species.elevMaxM) {
      return clamp((habitat.elevationM - species.elevMaxM) / 25);
    }
    return 0;
  }

  function threatStress(habitat, scenario) {
    return clamp(
      (habitat.fireRisk + scenario.fire) * 0.35 +
        (habitat.floodRisk + scenario.flood) * 0.30 +
        (habitat.encroachment + scenario.encroachment) * 0.35
    );
  }

  function scenarioIntensity(species, scenario) {
    return clamp(
      scenario.tempRise * species.heatSensitivity * 7 +
        Math.max(0, -scenario.rainChange) * 0.35 +
        scenario.forestLoss * 0.45
    );
  }

  function statusForScore(score) {
    if (score >= 70) {
      return 'CRITICAL';
    }
    if (score >= 45) {
      return 'WARNING';
    }
    return 'SAFE';
  }

  function rangerActions(status, species) {
    if (status === 'CRITICAL') {
      return [
        'Alert the ranger team and protect the remaining forest corridor.',
        'Prepare an alternative habitat protection plan now.',
        'Increase fire, flood and encroachment patrols.',
        'Monitor species movement every week.',
        species.conservationAction
      ];
    }
    if (status === 'WARNING') {
      return [
        'Increase habitat monitoring to monthly checks.',
        'Start reforestation in degraded patches.',
        'Prepare fire and flood response equipment.',
        'Review the risk again next season.',
        species.conservationAction
      ];
    }
    return [
      'Continue routine habitat monitoring.',
      'Protect current forest cover and water sources.',
      'Record species sightings for GBIF validation.',
      species.conservationAction
    ];
  }

  function explanation(result) {
    var top = result.reasons[0];
    var second = result.reasons[1];
    return (
      result.species + ' in ' + result.habitat + ' is ' + result.status +
      ' with a risk score of ' + result.riskScore + '/100. ' +
      'The strongest stress is ' + top.factor.toLowerCase() +
      ' (' + Math.round(top.stress) + '), followed by ' +
      second.factor.toLowerCase() + ' (' + Math.round(second.stress) + '). ' +
      'Future conditions reach ' + result.futureTempC + '°C, ' +
      result.futureRainMm + ' mm rainfall and ' +
      result.futureForestPct + '% forest cover.'
    );
  }

  function predict(speciesName, habitatName, rawScenario) {
    var species = findSpecies(speciesName);
    var habitat = findHabitat(habitatName);
    if (!species) {
      throw new Error('Unknown species: ' + speciesName);
    }
    if (!habitat) {
      throw new Error('Unknown habitat: ' + habitatName);
    }
    var scenario = validateScenario(rawScenario);
    var future = futureClimate(habitat, scenario);
    var heat = heatStress(species, future.tempC);
    var rain = rainStress(species, future.rainMm, scenario);
    var forest = forestStress(species, future.forestPct, scenario);
    var water = waterStress(species, habitat, scenario);
    var elevation = elevationStress(species, habitat);
    var threat = threatStress(habitat, scenario);
    var intensity = scenarioIntensity(species, scenario);

    var score = clamp(Math.round(
      heat * 0.24 +
      rain * 0.14 +
      forest * 0.20 +
      water * 0.10 +
      elevation * 0.10 +
      threat * 0.10 +
      intensity * 0.12
    ));

    /* Hard ecological limits. */
    if (future.tempC > species.tempMaxC + 2 || elevation > 70) {
      score = Math.max(score, 76);
    }
    /* Ecological squeeze: forest far below the species minimum under a
       strong climate scenario for a heat-sensitive species. */
    if (forest > 55 && intensity > 50 && species.heatSensitivity >= 1.4) {
      /* Floor 72 at demo-level squeeze; worse scenarios score higher
         (demo forest 76 / intensity 62 = exactly 72, severe ~81). */
      var excess = Math.max(0, forest - 76) * 0.15 + Math.max(0, intensity - 62) * 0.25;
      score = Math.max(score, Math.min(95, Math.round(72 + excess)));
    }

    var reasons = [
      { factor: 'Heat stress', stress: heat },
      { factor: 'Rainfall / water stress', stress: Math.max(rain, water) },
      { factor: 'Forest cover loss', stress: forest },
      { factor: 'Elevation mismatch', stress: elevation },
      { factor: 'Fire / flood / encroachment', stress: threat },
      { factor: 'Climate scenario intensity', stress: intensity }
    ].sort(function (a, b) {
      return b.stress - a.stress;
    });

    var stressBreakdown = [
      { key: 'heat', factor: 'Heat stress', stress: Math.round(heat * 10) / 10, weight: 0.24, explanation: 'Future ' + round(future.tempC, 1) + '°C vs species range ' + species.tempMinC + '-' + species.tempMaxC + '°C.' },
      { key: 'rain', factor: 'Rainfall stress', stress: Math.round(rain * 10) / 10, weight: 0.14, explanation: 'Future rainfall ' + Math.round(future.rainMm) + ' mm vs species minimum ' + species.rainMinMm + ' mm.' },
      { key: 'forest', factor: 'Forest stress', stress: Math.round(forest * 10) / 10, weight: 0.20, explanation: 'Future forest cover ' + round(future.forestPct, 1) + '% vs species minimum ' + species.forestMinPct + '%.' },
      { key: 'water', factor: 'Water stress', stress: Math.round(water * 10) / 10, weight: 0.10, explanation: 'Habitat water score ' + habitat.waterScore + '/100 vs species need ' + species.waterNeed + '/100 (prototype).' },
      { key: 'elevation', factor: 'Elevation stress', stress: Math.round(elevation * 10) / 10, weight: 0.10, explanation: 'Habitat ' + habitat.elevationM + ' m vs species range ' + species.elevMinM + '-' + species.elevMaxM + ' m.' },
      { key: 'threats', factor: 'Threat stress', stress: Math.round(threat * 10) / 10, weight: 0.10, explanation: 'Baseline fire/flood/encroachment prototype scores plus scenario additions.' },
      { key: 'scenario', factor: 'Scenario intensity', stress: Math.round(intensity * 10) / 10, weight: 0.12, explanation: 'Combined temperature rise, rainfall loss and forest loss in the user scenario.' }
    ];
    var result = {
      stressBreakdown: stressBreakdown,
      current: { tempC: habitat.meanTempC, rainMm: habitat.rainfallMm, forestPct: habitat.forestCoverPct, waterScore: habitat.waterScore, elevationM: habitat.elevationM, areaKm2: habitat.areaKm2 },
      future: { tempC: round(future.tempC, 1), rainMm: Math.round(future.rainMm), forestPct: round(future.forestPct, 1) },
      species: species.name,
      scientificName: species.scientificName,
      habitat: habitat.name,
      region: habitat.region,
      status: statusForScore(score),
      riskScore: score,
      scenario: scenario,
      futureTempC: round(future.tempC, 1),
      futureRainMm: Math.round(future.rainMm),
      futureForestPct: round(future.forestPct, 1),
      reasons: reasons,
      knownHabitat: species.knownHabitats.indexOf(habitat.name) !== -1,
      occurrence: ((DATA.occurrence||[]).find(function(o){return o.species===species.name&&o.habitat===habitat.name;})||null),
      actions: []
    };
    result.actions = rangerActions(result.status, species);
    result.explanation = explanation(result);
    return result;
  }

  function alternatives(speciesName, currentHabitat, rawScenario, limit) {
    var species = findSpecies(speciesName);
    if (!species) {
      throw new Error('Unknown species: ' + speciesName);
    }
    var scenario = validateScenario(rawScenario);
    var occ = DATA.occurrence || [];
    var ranked = DATA.habitats
      .filter(function (habitat) {
        return habitat.name !== currentHabitat && occ.some(function(o){return o.species===speciesName&&o.habitat===habitat.name;});
      })
      .map(function (habitat) {
        var result = predict(speciesName, habitat.name, scenario);
        var match = 100 - result.riskScore;
        var known = species.knownHabitats.indexOf(habitat.name) !== -1;
        var elevationFit =
          habitat.elevationM >= species.elevMinM &&
          habitat.elevationM <= species.elevMaxM;
        if (known) {
          match += 8;
        }
        if (elevationFit) {
          match += 5;
        }
        return {
          habitat: habitat.name,
          region: habitat.region,
          matchPct: Math.round(clamp(match, 1, 98)),
          riskScore: result.riskScore,
          status: result.status,
          knownHabitat: known,
          occurrenceCategory: (occ.find(function(o){return o.species===speciesName&&o.habitat===habitat.name;})||{}).category || null,
          elevationFit: elevationFit,
          elevationM: habitat.elevationM,
          areaKm2: habitat.areaKm2,
          lat: habitat.lat, lon: habitat.lon,
          explanation: result.status + ' at risk ' + result.riskScore + '/100 under the same scenario.' + (known ? ' Known habitat for this species.' : '') + (elevationFit ? ' Elevation fits the species range.' : '')
        };
      })
      .sort(function (a, b) {
        return b.matchPct - a.matchPct;
      });
    return ranked.slice(0, limit || 4);
  }

  function allHabitatRisks(speciesName, rawScenario) {
    return DATA.habitats.map(function (habitat) {
      return predict(speciesName, habitat.name, rawScenario);
    });
  }

  function compareScenarios(speciesName, habitatName, scenarios) {
    return scenarios.map(function (entry) {
      var result = predict(speciesName, habitatName, entry.scenario);
      return {
        label: entry.label,
        status: result.status,
        riskScore: result.riskScore,
        futureTempC: result.futureTempC,
        futureRainMm: result.futureRainMm,
        futureForestPct: result.futureForestPct
      };
    });
  }

  return {
    clamp: clamp,
    findSpecies: findSpecies,
    findHabitat: findHabitat,
    validateScenario: validateScenario,
    predict: predict,
    alternatives: alternatives,
    allHabitatRisks: allHabitatRisks,
    compareScenarios: compareScenarios,
    statusForScore: statusForScore
  };
};
