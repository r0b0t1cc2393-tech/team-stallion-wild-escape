const test = require('node:test');
const assert = require('node:assert/strict');
const DATA = require('../src/data').loadAll();
const detector = require('../src/detector')(DATA);

test('AI auto-filled scenario: Red Panda + Langtang demo values and CRITICAL 72', () => {
  const auto = detector.autoScenario('Red Panda', 'Langtang National Park');
  assert.deepEqual(auto.scenario, { tempRise: 3, rainChange: -30, forestLoss: 40, fire: 10, flood: 0, encroachment: 10 });
  assert.equal(auto.auto_filled, true);
  assert.equal(auto.rows.length, 6);
  assert.ok(auto.rows.every(r => r.data_type === 'Projection' && ['Observed', 'Derived'].includes(r.basis_type) && r.source_basis.length > 30));
  const result = detector.predict('Red Panda', 'Langtang National Park', auto.scenario);
  assert.equal(result.status, 'CRITICAL');
  assert.equal(result.riskScore, 72);
  const alternatives = detector.alternatives('Red Panda', 'Langtang National Park', auto.scenario, 6);
  assert.equal(alternatives[0].habitat, 'Makalu Barun National Park');
  assert.equal(alternatives[0].status, 'SAFE');
});

test('AI auto-filled scenario varies from actual species and habitat inputs', () => {
  const tiger = detector.autoScenario('Bengal Tiger', 'Chitwan National Park');
  const snow = detector.autoScenario('Snow Leopard', 'Sagarmatha National Park');
  assert.notDeepEqual(tiger.scenario, snow.scenario);
  assert.ok(tiger.scenario.flood > 0);
  assert.ok(snow.scenario.tempRise > tiger.scenario.tempRise);
  assert.throws(() => detector.autoScenario('Unknown', 'Chitwan National Park'), /Unknown species/);
});
