/* LEGACY: seed MongoDB (Supabase is primary — see seed-supabase.js).
   Seed MongoDB with real Wild Escape data from repo CSVs/datasets.
   Usage: set MONGODB_URI in server/.env, then npm run seed */
require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const mongoose = require('mongoose');
const { loadAll } = require('./src/data');
const models = require('./src/models');
(async () => {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI not set in server/.env — cannot seed. Server still runs in honest fallback mode.');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  const data = loadAll();
  for (const s of data.species) await models.Species.updateOne({ name: s.name }, s, { upsert: true });
  for (const h of data.habitats) await models.Habitat.updateOne({ name: h.name }, h, { upsert: true });
  for (const d of data.datasets) await models.Dataset.updateOne({ key: d.key }, d, { upsert: true });
  console.log(`Seeded ${await models.Species.countDocuments()} species, ${await models.Habitat.countDocuments()} habitats, ${await models.Dataset.countDocuments()} datasets into MongoDB.`);
  await mongoose.disconnect();
})().catch(e => { console.error('Seed failed:', e.message); process.exit(1); });
