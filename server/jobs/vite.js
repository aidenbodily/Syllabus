import { createJobsHandler } from './http.js';

// Same API in dev and preview. A production host runs serve.js behind /api/jobs.
export function jobsApiPlugin() {
  const handler = createJobsHandler();
  return {
    name: 'syllabus-job-search',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}
