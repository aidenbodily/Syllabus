import { createServer } from 'node:http';
import { createJobsHandler } from './http.js';

const port = Number(process.env.JOBS_PORT || 8788);
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw new Error('JOBS_PORT must be between 1024 and 65535.');
createServer(createJobsHandler()).listen(port, '127.0.0.1', () => {
  console.log(`Job search API: http://127.0.0.1:${port}/api/jobs`);
});
