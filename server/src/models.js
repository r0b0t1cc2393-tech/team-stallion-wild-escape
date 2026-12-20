/* LEGACY (MongoDB/Mongoose): kept for reference only. Supabase is the
   primary database now; the server does not require or connect to Mongo. */
const mongoose = require('mongoose');
const speciesSchema = new mongoose.Schema({
  name: { type: String, unique: true, index: true }, scientificName: String, iucnStatus: String,
  tempMinC: Number, tempMaxC: Number, elevMinM: Number, elevMaxM: Number, rainMinMm: Number,
  forestMinPct: Number, waterNeed: Number, heatSensitivity: Number, gbifNepalRecords: Number,
  description: String, mainThreats: String, conservationAction: String, knownHabitats: [String]
}, { timestamps: true });
const habitatSchema = new mongoose.Schema({
  name: { type: String, unique: true, index: true }, region: String, lat: Number, lon: Number,
  elevationM: Number, meanTempC: Number, rainfallMm: Number, forestCoverPct: Number,
  waterScore: Number, fireRisk: Number, floodRisk: Number, encroachment: Number, areaKm2: Number
}, { timestamps: true });
const datasetSchema = new mongoose.Schema({
  key: { type: String, unique: true }, title: String, source: String, period: String,
  kind: String, description: String, records: Number
}, { timestamps: true });
const predictionSchema = new mongoose.Schema({
  species: String, habitat: String, scenario: Object, status: String, riskScore: Number,
  topAlternative: String, matchPct: Number
}, { timestamps: true });
const boardPinSchema = new mongoose.Schema({
  pinId: { type: String, unique: true }, title: String, category: String, saves: { type: Number, default: 0 }
}, { timestamps: true });
const chatLogSchema = new mongoose.Schema({
  question: String, provider: String, offline: Boolean
}, { timestamps: true });
module.exports = {
  Species: mongoose.models.Species || mongoose.model('Species', speciesSchema),
  Habitat: mongoose.models.Habitat || mongoose.model('Habitat', habitatSchema),
  Dataset: mongoose.models.Dataset || mongoose.model('Dataset', datasetSchema),
  Prediction: mongoose.models.Prediction || mongoose.model('Prediction', predictionSchema),
  BoardPin: mongoose.models.BoardPin || mongoose.model('BoardPin', boardPinSchema),
  ChatLog: mongoose.models.ChatLog || mongoose.model('ChatLog', chatLogSchema)
};
