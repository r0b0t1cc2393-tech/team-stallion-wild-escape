/* Wild Escape API on Netlify: wraps the existing Express app
   (server/src/index.js) as a serverless function. The same app runs
   locally / on Render via `node server/src/index.js`.
   Redirect in netlify.toml maps /api/* -> this function; Express routes
   expect the /api prefix, so normalize the path before handing over. */
const serverless = require('serverless-http');
const app = require('../../server/src/index');

const handler = serverless(app, {
  request: (req, event) => {
    /* Netlify rewrite passes the splat path; rebuild the original /api URL
       so Express routing matches local behaviour exactly. */
    const raw = (event && (event.rawUrl || event.path)) || req.url || '';
    let pathname = raw;
    try { pathname = new URL(raw).pathname; } catch (e) { /* raw is a path */ }
    if (pathname.startsWith('/.netlify/functions/api')) {
      pathname = '/api' + pathname.slice('/.netlify/functions/api'.length);
    } else if (!pathname.startsWith('/api')) {
      pathname = '/api' + (pathname.startsWith('/') ? pathname : '/' + pathname);
    }
    req.url = pathname + (req.url && req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '');
  }
});

exports.handler = async (event, context) => {
  /* Reuse warm container state (Supabase cache / auto-seed promise). */
  context.callbackWaitsForEmptyEventLoop = false;
  return handler(event, context);
};
