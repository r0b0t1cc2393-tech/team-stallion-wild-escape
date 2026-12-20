const app = require('../server/src/index');
module.exports = (req, res) => {
  try {
    const u = new URL(req.url, 'http://localhost');
    const p = u.searchParams.get('__path');
    if (p !== null) {
      u.searchParams.delete('__path');
      const q = u.searchParams.toString();
      req.url = '/api/' + p.replace(/^\/+/, '') + (q ? '?' + q : '');
    } else if (req.url && !req.url.startsWith('/api')) {
      req.url = '/api' + (req.url.startsWith('/') ? req.url : '/' + req.url);
    }
  } catch (e) {}
  return app(req, res);
};
