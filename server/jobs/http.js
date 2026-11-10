import { createSearchService, parseSearchParams } from './search.js';

export function createJobsHandler(search = createSearchService()) {
  const clients = new Map();
  return async function jobsHandler(
    req,
    res,
    next = () => {
      res.statusCode = 404;
      res.end('Not found');
    },
  ) {
    const url = new URL(req.url, 'http://localhost');
    const warming = url.pathname === '/api/jobs/warm';
    if (url.pathname !== '/api/jobs' && !warming) return next();
    const send = (status, data) => {
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(JSON.stringify(data));
    };
    const method = warming ? 'POST' : 'GET';
    if (req.method !== method) {
      res.setHeader('Allow', method);
      return send(405, { error: `Use ${method} for this job endpoint.` });
    }
    if (req.url.length > 2000) return send(400, { error: 'Search request is too long.' });
    let criteria;
    try {
      if (warming) {
        if (url.search) throw new Error('Warm requests do not accept parameters.');
      } else criteria = parseSearchParams(url.searchParams);
    } catch (error) {
      return send(400, { error: error.message });
    }
    const now = Date.now();
    for (const [key, item] of clients) if (item.reset <= now) clients.delete(key);
    const key = req.socket.remoteAddress;
    const client = clients.get(key) || { count: 0, reset: now + 60000 };
    if ((!clients.has(key) && clients.size >= 512) || ++client.count > 30) {
      res.setHeader('Retry-After', '60');
      return send(429, { error: 'Too many requests. Wait a minute and try again.' });
    }
    clients.set(key, client);
    try {
      if (warming) {
        void search.warm().catch(() => {});
        return send(202, { status: 'accepted' });
      }
      const result = await search(criteria);
      if (result.sources.every((source) => source.status === 'unavailable'))
        return send(503, {
          ...result,
          error: 'Job sources are unavailable right now. Try again shortly.',
        });
      return send(200, result);
    } catch {
      return send(502, { error: 'Could not search jobs. Try again shortly.' });
    }
  };
}
