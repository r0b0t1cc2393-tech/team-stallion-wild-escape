/* Wild Escape API on Vercel: catch-all serverless function wrapping the
   existing Express app (server/src/index.js). Vercel routes every
   /api/* request here and preserves the original URL, so Express
   routing matches local / Render behaviour exactly. The same app runs
   locally via `node server/src/index.js`. */
const app = require('../server/src/index');

module.exports = (req, res) => {
  /* Defensive path normalization: if a rewrite ever delivers the
     function path instead of the original /api URL, restore it. */
  if (req.url && !req.url.startsWith('/api')) {
    req.url = '/api' + (req.url.startsWith('/') ? req.url : '/' + req.url);
  }
  return app(req, res);
};
